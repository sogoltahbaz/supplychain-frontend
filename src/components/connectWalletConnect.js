import { ethers } from "ethers";
import EthereumProvider from "@walletconnect/ethereum-provider";
import { SEPOLIA_ID } from "../constants/constants";

export async function connectWalletConnect(projectId) {
  if (!projectId) throw new Error("WalletConnect projectId required");
  const wc = await EthereumProvider.init({
    projectId,
    chains: [SEPOLIA_ID],
    showQrModal: true,
    methods: ["eth_sendTransaction", "eth_signTypedData_v4", "personal_sign", "eth_sign"],
    events: ["accountsChanged", "chainChanged"],
    metadata: {
      name: "SupplyChain DApp",
      description: "NFT Supply Chain",
      url: window?.location?.origin || "https://example.org",
      icons: ["https://avatars.githubusercontent.com/u/37784886?s=200&v=4"],
    },
  });
  await wc.enable();
  const provider = new ethers.providers.Web3Provider(wc);
  const signer = provider.getSigner();
  const address = await signer.getAddress();
  return { provider, signer, address };
}
