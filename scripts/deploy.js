const hre = require("hardhat");

async function main() {
  console.log("Deploying FlashAuction...");

  const FlashAuction = await hre.ethers.getContractFactory("FlashAuction");
  const flashAuction = await FlashAuction.deploy();

  await flashAuction.waitForDeployment();

  const address = await flashAuction.getAddress();
  console.log("FlashAuction deployed to:", address);
  console.log("Explorer: https://explorer-sepolia.megaeth.com/address/" + address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

