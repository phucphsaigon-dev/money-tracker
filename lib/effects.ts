/**
 * Tính hiệu ứng thay đổi số dư:
 * - ASSET wallet: balance là tài sản đang có (tăng với INCOME/TRANSFER vào, giảm với EXPENSE/TRANSFER ra)
 * - LIABILITY wallet (thẻ tín dụng): balance là dư nợ (tăng khi chi tiêu, giảm khi trả nợ)
 */
export function applyDelta(isLiability: boolean, delta: number, decimalPlaces = 2) {
  const factor = isLiability ? -1 : 1;
  const value = Number(
    (delta * factor).toFixed(decimalPlaces)
  );
  return value;
}

export function isLiability(wallet: { assetType: string }) {
  return wallet.assetType === "LIABILITY";
}