import { ethers } from "ethers";
import { SEPOLIA_HEX, SEPOLIA_PARAMS } from "../constants/constants";

async function ensureSepolia(provider) {
  const chainId = await provider.request({ method: "eth_chainId" });
  if (chainId !== SEPOLIA_HEX) {
    try {
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_HEX }],
      });
    } catch (e) {
      if (e?.code === 4902) {
        await provider.request({
          method: "wallet_addEthereumChain",
          params: [SEPOLIA_PARAMS],
        });
      } else {
        throw e;
      }
    }
  }
}

export async function connectCoinbaseInjected() {
  const eth = window.ethereum;
  if (!eth) throw new Error("هیچ provider‌ای یافت نشد.");

  let cb = null;

  if (Array.isArray(eth.providers) && eth.providers.length) {
    cb =
      eth.providers.find((p) => p && p.isCoinbaseWallet) ||
      eth.providers.find((p) => p?.provider?.isCoinbaseWallet) ||
      null;
  }

  if (!cb && eth.isCoinbaseWallet) cb = eth;

  if (!cb) {
    throw new Error("Coinbase Wallet (افزونه) پیدا نشد.");
  }

  await cb.request({ method: "eth_requestAccounts" });
  await ensureSepolia(cb);

  const provider = new ethers.providers.Web3Provider(cb);
  const signer = provider.getSigner();
  const address = await signer.getAddress();
  return { provider, signer, address };
}
