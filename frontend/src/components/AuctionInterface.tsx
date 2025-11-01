import { useState, useEffect } from 'react'
import { useAccount, useWriteContract, useReadContract, useWatchContractEvent } from 'wagmi'
import { FLASH_AUCTION_ADDRESS, FLASH_AUCTION_ABI } from '../contractConfig'
import { parseEther, formatEther } from 'viem'

export default function AuctionInterface() {
  const { address, isConnected } = useAccount()
  const [activeTab, setActiveTab] = useState<'create' | 'browse'>('browse')
  const [itemName, setItemName] = useState('')
  const [startingPrice, setStartingPrice] = useState('')
  const [duration, setDuration] = useState('300') // 5 minutes
  const [minIncrement, setMinIncrement] = useState('0.001')
  const [bidAmount, setBidAmount] = useState('')
  const [selectedAuction, setSelectedAuction] = useState<bigint | null>(null)

  const { writeContract, isPending: isCreating } = useWriteContract()
  const { writeContract: placeBid, isPending: isBidding } = useWriteContract()

  // Watch for new bids
  useWatchContractEvent({
    address: FLASH_AUCTION_ADDRESS,
    abi: FLASH_AUCTION_ABI,
    eventName: 'BidPlaced',
    onLogs() {
      // Refresh auction data
      window.location.reload()
    },
  })

  const createAuction = async () => {
    if (!isConnected) return
    
    try {
      await writeContract({
        address: FLASH_AUCTION_ADDRESS,
        abi: FLASH_AUCTION_ABI,
        functionName: 'createAuction',
        args: [
          itemName,
          parseEther(startingPrice),
          BigInt(duration),
          parseEther(minIncrement),
        ],
      })
      alert('Auction created!')
      setActiveTab('browse')
    } catch (error) {
      console.error(error)
      alert('Failed to create auction')
    }
  }

  const handleBid = async (auctionId: bigint) => {
    if (!isConnected || !bidAmount) return

    try {
      await placeBid({
        address: FLASH_AUCTION_ADDRESS,
        abi: FLASH_AUCTION_ABI,
        functionName: 'placeBid',
        args: [auctionId],
        value: parseEther(bidAmount),
      })
      alert('Bid placed!')
      setBidAmount('')
    } catch (error) {
      console.error(error)
      alert('Failed to place bid')
    }
  }

  return (
    <div className="auction-interface">
      <div className="tabs">
        <button
          className={activeTab === 'browse' ? 'active' : ''}
          onClick={() => setActiveTab('browse')}
        >
          Browse Auctions
        </button>
        <button
          className={activeTab === 'create' ? 'active' : ''}
          onClick={() => setActiveTab('create')}
        >
          Create Auction
        </button>
      </div>

      {activeTab === 'create' && (
        <div className="create-form">
          <h2>Create New Auction</h2>
          <input
            type="text"
            placeholder="Item Name"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
          />
          <input
            type="text"
            placeholder="Starting Price (ETH)"
            value={startingPrice}
            onChange={(e) => setStartingPrice(e.target.value)}
          />
          <input
            type="number"
            placeholder="Duration (seconds)"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
          <input
            type="text"
            placeholder="Min Bid Increment (ETH)"
            value={minIncrement}
            onChange={(e) => setMinIncrement(e.target.value)}
          />
          <button onClick={createAuction} disabled={isCreating || !isConnected}>
            {isCreating ? 'Creating...' : 'Create Auction'}
          </button>
        </div>
      )}

      {activeTab === 'browse' && (
        <AuctionList
          selectedAuction={selectedAuction}
          setSelectedAuction={setSelectedAuction}
          bidAmount={bidAmount}
          setBidAmount={setBidAmount}
          onBid={handleBid}
        />
      )}
    </div>
  )
}

function AuctionList({ selectedAuction, setSelectedAuction, bidAmount, setBidAmount, onBid }: any) {
  const [auctions, setAuctions] = useState<any[]>([])

  // Mock auctions for demo - in production, fetch from contract events
  useEffect(() => {
    // This would fetch from contract events in production
    setAuctions([
      {
        id: 1n,
        itemName: 'Rare NFT #1234',
        currentBid: '1.5',
        endTime: Date.now() + 300000,
        bidCount: 5,
      },
    ])
  }, [])

  return (
    <div className="auction-list">
      <h2>Active Auctions</h2>
      {auctions.map((auction) => (
        <div key={auction.id.toString()} className="auction-card">
          <h3>{auction.itemName}</h3>
          <p>Current Bid: {formatEther(BigInt(parseFloat(auction.currentBid) * 1e18))} ETH</p>
          <p>Bids: {auction.bidCount}</p>
          {selectedAuction === auction.id ? (
            <div className="bid-form">
              <input
                type="text"
                placeholder="Your bid (ETH)"
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
              />
              <button onClick={() => onBid(auction.id)}>Place Bid</button>
              <button onClick={() => setSelectedAuction(null)}>Cancel</button>
            </div>
          ) : (
            <button onClick={() => setSelectedAuction(auction.id)}>Place Bid</button>
          )}
        </div>
      ))}
    </div>
  )
}

