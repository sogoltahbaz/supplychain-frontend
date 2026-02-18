import { ethers } from "ethers";
import { SEPOLIA_HEX, SEPOLIA_PARAMS } from "../constants/constants";

const RDNS = {
  metamask: "io.metamask",
  brave: "com.brave.wallet",
  okx: "com.okex.wallet",
  taho: "xyz.taho",
};

function pick6963(target) {
  const list = [];
  window.addEventListener("eip6963:announceProvider", (e) => list.push(e.detail), { once: true });
  window.dispatchEvent(new Event("eip6963:requestProvider"));

  if (!target) return list[0]?.provider;
  const rdns = RDNS[target];
  const found = list.find((p) => (p.info?.rdns || "").toLowerCase().includes(rdns));
  return found?.provider;
}

async function ensureSepolia(provider) {
  const chainId = await provider.request({ method: "eth_chainId" });
  if (chainId !== SEPOLIA_HEX) {
    try {
      await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: SEPOLIA_HEX }] });
    } catch (e) {
      if (e.code === 4902) {
        await provider.request({ method: "wallet_addEthereumChain", params: [SEPOLIA_PARAMS] });
      } else {
        throw e;
      }
    }
  }
}

export async function connectInjected(target) {
  const injected = pick6963(target) || window.ethereum;
  if (!injected) throw new Error("No injected provider");
  await injected.request({ method: "wallet_requestPermissions", params: [{ eth_accounts: {} }] });
  await ensureSepolia(injected);
  const provider = new ethers.providers.Web3Provider(injected);
  await provider.send("eth_requestAccounts", []);
  const signer = provider.getSigner();
  const address = await signer.getAddress();
  return { provider, signer, address };
}
