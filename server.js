const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(express.json());

// Initialize database template file if it does not exist
if (!fs.existsSync(DB_FILE)) {
  const initialData = {
    balance: 1450000,
    target: 8000000,
    transactions: [
      { id: 1, donor: "The Amani Trust", amount: 480000, method: "Bank Transfer", fund: "ILEPU Build", timestamp: "2026-07-01 10:15" },
      { id: 2, donor: "Safari Logistics Ltd", amount: 250000, method: "Card", fund: "Scholarships", timestamp: "2026-06-28 14:30" },
      { id: 3, donor: "A. Karanja", amount: 960000, method: "M-Pesa", fund: "ILEPU Build", timestamp: "2026-06-25 09:12" }
    ]
  };
  fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
}

// Helper to read/write database tracking values
const readDB = () => JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
const writeDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

// API Endpoints
app.get('/api/data', (req, res) => res.json(readDB()));

app.post('/api/transactions', (req, res) => {
  const { donor, amount, method, fund } = req.body;
  if (!donor || !amount || !method || !fund) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const db = readDB();
  const newTx = {
    id: Date.now(),
    donor,
    amount: parseFloat(amount),
    method,
    fund,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };

  db.transactions.unshift(newTx);
  db.balance += newTx.amount;
  writeDB(db);

  res.status(201).json({ success: true, transaction: newTx, balance: db.balance });
});

// Front-End Single Page Interface Server
app.get('/', (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ILEPU Foundation — Transaction Ledger</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Karla:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --ink: #211a12; --ink-soft: #4a3f33; --ivory: #f7f1e6; --ivory-deep: #efe6d4;
      --paper: #fffdf8; --dawn: #e0962f; --dawn-deep: #c2731a; --ember: #a8421f;
      --acacia: #5d6b3e; --teal: #1f4c4a; --line: #d8cab0;
      --shadow: 0 4px 20px rgba(33,26,18,.08);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Karla', sans-serif; }
    body { background: var(--ivory); color: var(--ink); padding: 20px; }
    .container { max-width: 1100px; margin: 0 auto; }
    
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; flex-wrap: wrap; gap: 15px; }
    h1 { font-family: 'Fraunces', serif; font-size: 2rem; }
    
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 30px; }
    .stat-card { background: var(--paper); padding: 24px; border-radius: 16px; border: 1px solid var(--line); box-shadow: var(--shadow); }
    .stat-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--ink-soft); font-weight: 700; }
    .stat-val { font-family: 'Fraunces', serif; font-size: 2.2rem; font-weight: 700; margin-top: 5px; color: var(--teal); }
    
    .main-grid { display: grid; grid-template-columns: 1fr 2fr; gap: 30px; }
    @media(max-width: 850px) { .main-grid { grid-template-columns: 1fr; } }
    
    .panel { background: var(--paper); border: 1px solid var(--line); border-radius: 16px; padding: 24px; box-shadow: var(--shadow); height: fit-content; }
    .panel h2 { font-family: 'Fraunces', serif; font-size: 1.3rem; margin-bottom: 20px; border-bottom: 2px solid var(--ivory-deep); padding-bottom: 8px; }
    
    .form-group { margin-bottom: 15px; }
    label { display: block; font-size: 0.8rem; font-weight: 700; color: var(--ink-soft); margin-bottom: 6px; }
    input, select { width: 100%; padding: 12px; border: 1px solid var(--line); background: var(--paper); border-radius: 10px; font-size: 0.95rem; }
    input:focus, select:focus { outline: 2px solid var(--dawn); }
    
    button { width: 100%; background: var(--ember); color: white; border: none; padding: 14px; border-radius: 99px; font-size: 0.95rem; font-weight: 700; cursor: pointer; transition: 0.2s; margin-top: 10px; }
    button:hover { background: var(--ink); transform: translateY(-1px); }
    
    .table-container { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem; }
    th { padding: 12px; background: var(--ivory-deep); font-weight: 700; color: var(--ink-soft); }
    td { padding: 14px 12px; border-bottom: 1px solid var(--line); }
    
    .badge { display: inline-block; padding: 4px 10px; border-radius: 99px; font-size: 0.75rem; font-weight: 700; }
    .bg-build { background: #fbe7cf; color: var(--ember); }
    .bg-scholar { background: #eaf0dd; color: var(--acacia); }
    
    .toast { position: fixed; bottom: 20px; right: 20px; background: var(--teal); color: white; padding: 12px 24px; border-radius: 10px; box-shadow: var(--shadow); display: none; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>ILEPU Ledger Pipeline</h1>
        <p style="color: var(--ink-soft)">Live internal database application</p>
      </div>
    </header>

    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Total Funding Raised</div>
        <div class="stat-val" id="total-raised">KES 0</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Phase 1 Target Metric</div>
        <div class="stat-val" id="target-progress">0%</div>
      </div>
    </div>

    <div class="main-grid">
      <div class="panel">
        <h2>Post New Transaction</h2>
        <form id="tx-form" onsubmit="submitTransaction(event)">
          <div class="form-group">
            <label>Donor / Partner Identity</label>
            <input type="text" id="donor" required placeholder="e.g., Jane Doe Trust">
          </div>
          <div class="form-group">
            <label>Contribution Amount (KES)</label>
            <input type="number" id="amount" required placeholder="Amount in Shillings">
          </div>
          <div class="form-group">
            <label>Payment Channel</label>
            <select id="method">
              <option value="M-Pesa">M-Pesa</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Card">Credit/Debit Card</option>
            </select>
          </div>
          <div class="form-group">
            <label>Designated Allocation Fund</label>
            <select id="fund">
              <option value="ILEPU Build">ILEPU Build Target Fund</option>
              <option value="Scholarships">Scholarships Program</option>
            </select>
          </div>
          <button type="submit">Commit Transaction</button>
        </form>
      </div>

      <div class="panel">
        <h2>Audit History & Logs</h2>
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Donor</th>
                <th>Amount</th>
                <th>Channel</th>
                <th>Fund Destination</th>
                <th>Date Logged</th>
              </tr>
            </thead>
            <tbody id="ledger-body">
              </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <div class="toast" id="toast">Successfully committed!</div>

  <script>
    async function loadData() {
      const res = await fetch('/api/data');
      const data = await res.json();
      
      document.getElementById('total-raised').textContent = 'KES ' + data.balance.toLocaleString();
      const percentage = ((data.balance / data.target) * 100).toFixed(1);
      document.getElementById('target-progress').textContent = percentage + '%';

      const tbody = document.getElementById('ledger-body');
      tbody.innerHTML = data.transactions.map(tx => \`
        <tr>
          <td style="font-weight:600">\${tx.donor}</td>
          <td>KES \${tx.amount.toLocaleString()}</td>
          <td>\${tx.method}</td>
          <td><span class="badge \${tx.fund === 'ILEPU Build' ? 'bg-build' : 'bg-scholar'}">\${tx.fund}</span></td>
          <td style="color:var(--ink-soft); font-size:0.8rem">\${tx.timestamp}</td>
        </tr>
      \`).join('');
    }

    async function submitTransaction(e) {
      e.preventDefault();
      const payload = {
        donor: document.getElementById('donor').value,
        amount: document.getElementById('amount').value,
        method: document.getElementById('method').value,
        fund: document.getElementById('fund').value,
      };

      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        document.getElementById('tx-form').reset();
        showToast();
        loadData();
      }
    }

    function showToast() {
      const t = document.getElementById('toast');
      t.style.display = 'block';
      setTimeout(() => t.style.display = 'none', 3000);
    }

    window.onload = loadData;
  </script>
</body>
</html>
  `);
});

app.listen(PORT, () => console.log(\`Server running at http://localhost:\${PORT}\`));