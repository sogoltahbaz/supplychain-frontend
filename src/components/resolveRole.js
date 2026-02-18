import { ethers } from "ethers";
import { CONTRACT_ADDRESS, READ_RPC } from "../constants/constants";

const MIN_ABI = [
  "function getUserRole(address) view returns (bytes32)",
  "function ADMIN() view returns (bytes32)",
  "function SUPPLIER() view returns (bytes32)",
  "function CUSTOMER() view returns (bytes32)",
];

function bytesToName(b, k) {
  if (!b) return "NO_ROLE";
  const z = ethers.constants.HashZero;
  if (b === z) return "NO_ROLE";
  if (b === k.ADMIN) return "ADMIN";
  if (b === k.SUPPLIER) return "SUPPLIER";
  if (b === k.CUSTOMER) return "CUSTOMER";
  return "NO_ROLE";
}

export async function resolveRole(address, _provider) {
  if (!/^0x[a-fA-F0-9]{40}$/.test((CONTRACT_ADDRESS || "").trim())) return "NO_ROLE";
  const readProvider = _provider || new ethers.providers.JsonRpcProvider(READ_RPC);
  const c = new ethers.Contract(CONTRACT_ADDRESS, MIN_ABI, readProvider);

  let keys = {};
  try {
    const [A, S, C] = await Promise.all([c.ADMIN(), c.SUPPLIER(), c.CUSTOMER()]);
    keys = { ADMIN: A, SUPPLIER: S, CUSTOMER: C };
  } catch {
    keys = { ADMIN: ethers.utils.id("ADMIN"), SUPPLIER: ethers.utils.id("SUPPLIER"), CUSTOMER: ethers.utils.id("CUSTOMER") };
  }

  try {
    const b = await c.getUserRole(address);
    return bytesToName(b, keys);
  } catch {
    return "NO_ROLE";
  }
}
