export type Account = { account_number: string; name: string; balance: number };
export const money = (value: number) => new Intl.NumberFormat('en-RW').format(value);
export const feeFor = (amount: number) => amount > 10000 ? Math.floor(amount / 100) : 0;

export function validateTransfer(sender: Account | undefined, receiver: string, input: string) {
  if (!sender || !receiver) return 'Choose a sender and a receiver.';
  if (sender.account_number === receiver) return 'Choose two different accounts.';
  const amount = Number(input);
  if (!/^\d+$/.test(input) || !Number.isSafeInteger(amount) || amount <= 0)
    return 'Enter a positive whole amount in RWF.';
  if (sender.balance < amount + feeFor(amount)) return 'Insufficient funds for the amount plus fee.';
  return '';
}

export async function apiRequest(base: string, path: string, record?: object) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(base.replace(/\/$/, '') + path, {
      method: record ? 'POST' : 'GET', signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      ...(record ? { body: JSON.stringify(record) } : {}),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed.');
    return data;
  } finally { clearTimeout(timer); }
}
