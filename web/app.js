"use strict";
const form = document.querySelector("#transfer-form");
const sender = document.querySelector("#sender");
const receiver = document.querySelector("#receiver");
const amount = document.querySelector("#amount");
const send = document.querySelector("#send");
const message = document.querySelector("#message");
const status = document.querySelector("#balance-status");
const format = value => new Intl.NumberFormat("en-RW").format(value);
let accounts = [];

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "error" : "success";
}

function renderAccounts(updated) {
  accounts = updated;
  const rows = accounts.map(account => {
    const row = document.createElement("tr");
    for (const value of [account.name, account.account_number, format(account.balance)]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  });
  document.querySelector("#balances").replaceChildren(...rows);
  for (const select of [sender, receiver]) {
    const previous = select.value;
    select.replaceChildren(new Option("Choose an account", ""),
      ...accounts.map(account => new Option(`${account.name} · ${account.account_number}`, account.account_number)));
    select.value = previous;
    select.disabled = false;
  }
  send.disabled = accounts.length === 0;
  status.textContent = `${accounts.length} accounts · RWF`;
}

async function loadAccounts() {
  const refresh = document.querySelector("#refresh");
  refresh.disabled = true;
  try {
    const response = await fetch("/accounts");
    if (!response.ok) throw new Error("Could not load accounts. Try refreshing.");
    renderAccounts((await response.json()).accounts);
  } catch (error) {
    status.textContent = error.message;
  } finally {
    refresh.disabled = false;
  }
}

amount.addEventListener("input", () => {
  const value = Number(amount.value);
  const fee = Number.isSafeInteger(value) && value > 10000 ? Math.floor(value / 100) : 0;
  document.querySelector("#fee-preview").textContent = `Fee: ${format(fee)} RWF`;
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const value = Number(amount.value);
  if (!Number.isSafeInteger(value) || value <= 0) {
    showMessage("Enter a positive whole amount in RWF.", true);
    return;
  }
  if (sender.value === receiver.value) {
    showMessage("Choose different sender and receiver accounts.", true);
    return;
  }
  const fee = value > 10000 ? Math.floor(value / 100) : 0;
  const account = accounts.find(item => item.account_number === sender.value);
  if (!account || account.balance < value + fee) {
    showMessage("Insufficient funds for the amount plus fee.", true);
    return;
  }
  send.disabled = true;
  try {
    const response = await fetch("/transfers", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({id: crypto.randomUUID(), from_account: sender.value,
        to_account: receiver.value, amount: value})
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Transfer rejected.");
    renderAccounts(result.accounts);
    showMessage(`Sent ${format(value)} RWF. Fee: ${format(result.fee)} RWF.`);
    amount.value = "";
    document.querySelector("#fee-preview").textContent = "Fee: 0 RWF";
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    send.disabled = false;
  }
});
document.querySelector("#refresh").addEventListener("click", loadAccounts);
loadAccounts();
