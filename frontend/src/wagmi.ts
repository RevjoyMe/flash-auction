import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { http } from 'wagmi'

export const config = getDefaultConfig({
  appName: 'Flash Auction',
  projectId: 'YOUR_PROJECT_ID',
  chains: [{
    id: 6342,
    name: 'MegaETH Testnet',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: {
      default: { http: ['https://carrot.megaeth.com/rpc'] },
    },
    blockExplorers: {
      default: { name: 'MegaETH Explorer', url: 'https://explorer-sepolia.megaeth.com' },
    },
  }],
  transports: {
    6342: http('https://carrot.megaeth.com/rpc'),
  },
  ssr: false,
})

