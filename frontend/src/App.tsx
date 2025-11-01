import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RainbowKitProvider, ConnectButton } from '@rainbow-me/rainbowkit'
import { config } from './wagmi'
import AuctionInterface from './components/AuctionInterface'
import '@rainbow-me/rainbowkit/styles.css'
import './App.css'

const queryClient = new QueryClient()

function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          <div className="app">
            <header>
              <div className="header-content">
                <h1>⚡ Flash Auction</h1>
                <p className="subtitle">Instant auctions with 10ms block precision</p>
                <div className="badge">MegaETH • Real-Time Bidding</div>
                <div className="wallet-connect">
                  <ConnectButton />
                </div>
              </div>
            </header>
            
            <main>
              <AuctionInterface />
            </main>
            
            <footer>
              <p>Built on MegaETH • Contract: 0x60849224bDcEd8bBF275fD86968cD9062D33a832</p>
            </footer>
          </div>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export default App

