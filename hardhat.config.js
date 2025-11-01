import "@nomicfoundation/hardhat-toolbox";
import * as dotenv from "dotenv";

dotenv.config();

const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

if (!PRIVATE_KEY) {
  console.warn("WARNING: PRIVATE_KEY not found in .env file");
}

export default {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    megaeth: {
      url: "https://carrot.megaeth.com/rpc",
      chainId: 6342,
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : []
    }
  }
};
