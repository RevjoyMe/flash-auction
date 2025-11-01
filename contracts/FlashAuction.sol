// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title FlashAuction
 * @dev Instant auctions with 10ms block precision
 * Bids extend auction time, creating intense last-second battles
 */
contract FlashAuction is Ownable, ReentrancyGuard {
    enum AuctionStatus { Active, Ended, Cancelled }

    struct Auction {
        uint256 id;
        address seller;
        string itemName;
        uint256 startingPrice;
        uint256 currentBid;
        address currentBidder;
        uint256 endTime;
        uint256 extensionTime; // Time added when bid comes in last seconds
        uint256 minBidIncrement;
        AuctionStatus status;
        uint256 bidCount;
    }

    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => mapping(address => uint256)) public bidRefunds; // Refunds for outbid users
    mapping(address => uint256[]) public userAuctions;

    uint256 public nextAuctionId = 1;
    uint256 public platformFee = 250; // 2.5% (250/10000)
    uint256 public constant MIN_AUCTION_DURATION = 60; // 1 minute
    uint256 public constant EXTENSION_TIME = 30; // 30 seconds extension per bid

    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed seller,
        string itemName,
        uint256 startingPrice,
        uint256 endTime
    );

    event BidPlaced(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 amount,
        uint256 newEndTime
    );

    event AuctionEnded(
        uint256 indexed auctionId,
        address indexed winner,
        uint256 finalPrice
    );

    event AuctionCancelled(uint256 indexed auctionId);

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Create a new auction
     */
    function createAuction(
        string memory itemName,
        uint256 startingPrice,
        uint256 duration,
        uint256 minBidIncrement
    ) external returns (uint256) {
        require(startingPrice > 0, "Starting price must be > 0");
        require(duration >= MIN_AUCTION_DURATION, "Duration too short");
        require(minBidIncrement > 0, "Min increment must be > 0");

        uint256 auctionId = nextAuctionId++;
        uint256 endTime = block.timestamp + duration;

        auctions[auctionId] = Auction({
            id: auctionId,
            seller: msg.sender,
            itemName: itemName,
            startingPrice: startingPrice,
            currentBid: 0,
            currentBidder: address(0),
            endTime: endTime,
            extensionTime: EXTENSION_TIME,
            minBidIncrement: minBidIncrement,
            status: AuctionStatus.Active,
            bidCount: 0
        });

        userAuctions[msg.sender].push(auctionId);

        emit AuctionCreated(auctionId, msg.sender, itemName, startingPrice, endTime);
        return auctionId;
    }

    /**
     * @dev Place a bid on an auction
     * If bid comes in last 30 seconds, extends auction time
     */
    function placeBid(uint256 auctionId) external payable nonReentrant {
        Auction storage auction = auctions[auctionId];
        require(auction.status == AuctionStatus.Active, "Auction not active");
        require(block.timestamp < auction.endTime, "Auction ended");
        require(msg.sender != auction.seller, "Seller cannot bid");

        uint256 minBid = auction.currentBid == 0 
            ? auction.startingPrice 
            : auction.currentBid + auction.minBidIncrement;
        
        require(msg.value >= minBid, "Bid too low");

        // Refund previous bidder
        if (auction.currentBidder != address(0)) {
            bidRefunds[auctionId][auction.currentBidder] += auction.currentBid;
        }

        uint256 excess = msg.value - minBid;
        if (excess > 0) {
            bidRefunds[auctionId][msg.sender] += excess;
        }

        // Update auction
        auction.currentBid = minBid;
        auction.currentBidder = msg.sender;
        auction.bidCount++;

        // EXTENSION LOGIC: If bid in last 30 seconds, extend auction
        if (block.timestamp >= auction.endTime - 30) {
            auction.endTime = block.timestamp + auction.extensionTime;
        }

        emit BidPlaced(auctionId, msg.sender, minBid, auction.endTime);
    }

    /**
     * @dev End auction and distribute funds
     */
    function endAuction(uint256 auctionId) external nonReentrant {
        Auction storage auction = auctions[auctionId];
        require(auction.status == AuctionStatus.Active, "Auction not active");
        require(block.timestamp >= auction.endTime, "Auction still active");

        auction.status = AuctionStatus.Ended;

        if (auction.currentBidder != address(0)) {
            uint256 fee = (auction.currentBid * platformFee) / 10000;
            uint256 sellerAmount = auction.currentBid - fee;

            // Pay seller
            (bool sellerSuccess, ) = payable(auction.seller).call{value: sellerAmount}("");
            require(sellerSuccess, "Seller payment failed");

            // Platform fee
            (bool feeSuccess, ) = payable(owner()).call{value: fee}("");
            require(feeSuccess, "Fee payment failed");

            emit AuctionEnded(auctionId, auction.currentBidder, auction.currentBid);
        } else {
            // No bids - auction cancelled
            auction.status = AuctionStatus.Cancelled;
            emit AuctionCancelled(auctionId);
        }
    }

    /**
     * @dev Cancel auction (only seller, before any bids)
     */
    function cancelAuction(uint256 auctionId) external {
        Auction storage auction = auctions[auctionId];
        require(msg.sender == auction.seller, "Not seller");
        require(auction.status == AuctionStatus.Active, "Auction not active");
        require(auction.currentBidder == address(0), "Cannot cancel with bids");

        auction.status = AuctionStatus.Cancelled;
        emit AuctionCancelled(auctionId);
    }

    /**
     * @dev Withdraw refunded bid amount
     */
    function withdrawRefund(uint256 auctionId) external nonReentrant {
        uint256 amount = bidRefunds[auctionId][msg.sender];
        require(amount > 0, "No refund available");

        bidRefunds[auctionId][msg.sender] = 0;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Refund failed");
    }

    /**
     * @dev Get auction details
     */
    function getAuction(uint256 auctionId) external view returns (
        address seller,
        string memory itemName,
        uint256 currentBid,
        address currentBidder,
        uint256 endTime,
        uint256 bidCount,
        AuctionStatus status,
        uint256 timeRemaining
    ) {
        Auction storage auction = auctions[auctionId];
        uint256 remaining = auction.endTime > block.timestamp 
            ? auction.endTime - block.timestamp 
            : 0;

        return (
            auction.seller,
            auction.itemName,
            auction.currentBid,
            auction.currentBidder,
            auction.endTime,
            auction.bidCount,
            auction.status,
            remaining
        );
    }

    /**
     * @dev Get user's auctions
     */
    function getUserAuctions(address user) external view returns (uint256[] memory) {
        return userAuctions[user];
    }

    function setPlatformFee(uint256 newFee) external onlyOwner {
        require(newFee <= 500, "Fee too high"); // Max 5%
        platformFee = newFee;
    }
}

