import { ethers } from "ethers";
import { CONTRACT_ADDRESS, READ_RPC, SEPOLIA_HEX } from "../constants/constants";

export function roleBytesToName(roleBytes, lookup) {
  if (roleBytes === ethers.constants.HashZero) return "NO_ROLE";
  if (lookup.ADMIN && roleBytes === lookup.ADMIN) return "ADMIN";
  if (lookup.SUPPLIER && roleBytes === lookup.SUPPLIER) return "SUPPLIER";
  if (lookup.CUSTOMER && roleBytes === lookup.CUSTOMER) return "CUSTOMER";
  const ADMIN = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("ADMIN"));
  const SUPPLIER = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("SUPPLIER"));
  const CUSTOMER = ethers.utils.keccak256(ethers.utils.toUtf8Bytes("CUSTOMER"));
  if (roleBytes === ADMIN) return "ADMIN";
  if (roleBytes === SUPPLIER) return "SUPPLIER";
  if (roleBytes === CUSTOMER) return "CUSTOMER";
  return "NO_ROLE";
}

async function ensureSepolia() {
  const chainId = await window.ethereum.request({ method: "eth_chainId" });
  if (chainId !== SEPOLIA_HEX) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_HEX }],
      });
    } catch (err) {
      throw err;
    }
  }
}

const MIN_ABI = [
  "function getUserRole(address) view returns (bytes32)",
  "function ADMIN() view returns (bytes32)",
  "function SUPPLIER() view returns (bytes32)",
  "function CUSTOMER() view returns (bytes32)",
];

let listenersSet = false;

export const connectMetaMask = async (setLoadingWallet, onConnected) => {
  try {
    if (!window.ethereum) { alert("MetaMask نصب نیست."); return; }
    setLoadingWallet?.("MetaMask");

    await window.ethereum.request({
      method: "wallet_requestPermissions",
      params: [{ eth_accounts: {} }],
    });

    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    const account = accounts[0];
    if (!account) { setLoadingWallet?.(null); return; }

    await ensureSepolia();

    const walletProvider = new ethers.providers.Web3Provider(window.ethereum);
    const signer = walletProvider.getSigner();
    const addr = (CONTRACT_ADDRESS || "").trim();
    if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) { setLoadingWallet?.(null); return; }

    let code = await walletProvider.getCode(addr);
    let readProvider = walletProvider;
    if (code === "0x" && READ_RPC) {
      readProvider = new ethers.providers.JsonRpcProvider(READ_RPC);
      code = await readProvider.getCode(addr);
    }
    if (code === "0x") { setLoadingWallet?.(null); return; }

    const readContract = new ethers.Contract(addr, MIN_ABI, readProvider);
    let constants = {};
    try {
      const [ADMIN, SUPPLIER, CUSTOMER] = await Promise.all([
        readContract.ADMIN(),
        readContract.SUPPLIER(),
        readContract.CUSTOMER(),
      ]);
      constants = { ADMIN, SUPPLIER, CUSTOMER };
    } catch {}

    const roleBytes = await readContract.getUserRole(account);
    const roleName = roleBytesToName(roleBytes, constants);

    localStorage.setItem("walletAddress", account);
    localStorage.setItem("userRole", roleName);

    onConnected?.(account, roleName);
    setLoadingWallet?.(null);

    if (!listenersSet) {
      listenersSet = true;
      window.ethereum.on?.("accountsChanged", async (accs) => {
        const a = accs[0];
        if (!a) {
          localStorage.removeItem("walletAddress");
          localStorage.setItem("userRole", "NO_ROLE");
          onConnected?.(null, "NO_ROLE");
          return;
        }
        try {
          await ensureSepolia();
          const rp = READ_RPC ? new ethers.providers.JsonRpcProvider(READ_RPC) : walletProvider;
          const rc = new ethers.Contract(CONTRACT_ADDRESS, MIN_ABI, rp);
          let consts = {};
          try {
            const [ADMIN, SUPPLIER, CUSTOMER] = await Promise.all([
              rc.ADMIN(),
              rc.SUPPLIER(),
              rc.CUSTOMER(),
            ]);
            consts = { ADMIN, SUPPLIER, CUSTOMER };
          } catch {}
          const r = await rc.getUserRole(a);
          const rn = roleBytesToName(r, consts);
          localStorage.setItem("walletAddress", a);
          localStorage.setItem("userRole", rn);
          onConnected?.(a, rn);
        } catch {
          onConnected?.(a, "NO_ROLE");
        }
      });

      window.ethereum.on?.("chainChanged", async () => {
        try {
          await ensureSepolia();
        } catch {}
      });
    }
  } catch {
    setLoadingWallet?.(null);
    alert("اتصال یا خواندن نقش با خطا مواجه شد.");
  }
};
