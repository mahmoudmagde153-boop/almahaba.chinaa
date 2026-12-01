const { createApp } = Vue;

createApp({
    data() {
        if (!localStorage.getItem('almahaba_v10_loaded')) {
            localStorage.setItem('almahaba_inventory', JSON.stringify(hardcodedInventory));
            localStorage.setItem('almahaba_v10_loaded', 'true');
        }
        
        let savedInv = JSON.parse(localStorage.getItem('almahaba_inventory'));
        if (!savedInv || savedInv.length === 0) {
            savedInv = hardcodedInventory;
            localStorage.setItem('almahaba_inventory', JSON.stringify(hardcodedInventory));
        }

        return {
            currentTab: 'dashboard',
            inventory: savedInv,
            customers: JSON.parse(localStorage.getItem('almahaba_customers') || '[]'),
            invoices: JSON.parse(localStorage.getItem('almahaba_invoices') || '[]'),
            payments: JSON.parse(localStorage.getItem('almahaba_payments') || '[]'),
            returns: JSON.parse(localStorage.getItem('almahaba_returns') || '[]'),
            
            searchQuery: '',
            showAddItemModal: false,
            newItem: { name: '', car_model: '', cost_price: null, sell_price: null, quantity: null },
            
            showEditItemModal: false,
            editItemData: { id: '', name: '', car_model: '', cost_price: null, sell_price: null, quantity: null },
            
            showAddCustomerModal: false,
            newCustomer: { name: '' },
            
            showPaymentModal: false,
            activeCustomerForPayment: null,
            paymentAmount: null,
            paymentMethod: 'Ã™Æ’Ã˜Â§Ã˜Â´',

            activeCustomerStatement: null,
            customerTransactions: [],
            cashFlowMonthFilter: new Date().toISOString().slice(0, 7), // YYYY-MM
            
            newInvoice: { customer_id: '', items: [] },
            newInvoiceDiscount: 0,
            newInvoicePaid: 0,
            newInvoicePaymentMethod: 'كاش',
            invoiceSearchQuery: '',
            selectedItemForInvoice: '',
            selectedItemQty: 1,
            showInvoiceDropdown: false,
            showReturnDropdown: false,
            activeInvoice: null,

            newReturn: { customer_id: '', items: [] },
            returnSearchQuery: '',
            selectedItemForReturn: '',
            selectedItemReturnQty: 1
        }
    },
    computed: {
        filteredInventory() {
            if (!this.searchQuery) return this.inventory;
            let q = this.searchQuery.toLowerCase();
            return this.inventory.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.car_model && i.car_model.toLowerCase().includes(q)));
        },
        filteredInvoiceItems() {
            if (!this.invoiceSearchQuery) return this.inventory.slice(0, 30);
            let q = this.invoiceSearchQuery.toLowerCase();
            return this.inventory.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.car_model && i.car_model.toLowerCase().includes(q))).slice(0, 30);
        },
        filteredReturnItems() {
            if (!this.returnSearchQuery) return this.inventory.slice(0, 30);
            let q = this.returnSearchQuery.toLowerCase();
            return this.inventory.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.car_model && i.car_model.toLowerCase().includes(q))).slice(0, 30);
        },
        totalItemsQuantity() { return this.inventory.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0); },
        totalCostValue() { return this.inventory.reduce((sum, item) => sum + ((Number(item.quantity) || 0) * (Number(item.cost_price) || 0)), 0); },
        totalSellValue() { return this.inventory.reduce((sum, item) => sum + ((Number(item.quantity) || 0) * (Number(item.sell_price) || 0)), 0); },
        totalCustomerDebts() { return this.customers.reduce((sum, cust) => sum + (Number(cust.balance) || 0), 0); },
        totalPaymentsReceived() { return this.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalCash() { return this.payments.filter(p => !p.method || p.method === 'Ã™Æ’Ã˜Â§Ã˜Â´').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalVisa() { return this.payments.filter(p => p.method === 'Ã™ÂÃ™Å Ã˜Â²Ã˜Â§').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalInstaPay() { return this.payments.filter(p => p.method === 'Ã˜Â§Ã™â€ Ã˜Â³Ã˜ÂªÃ˜Â§ Ã˜Â¨Ã˜Â§Ã™Å ').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalVCash() { return this.payments.filter(p => p.method === 'Ã™ÂÃ™Ë†Ã˜Â¯Ã˜Â§Ã™ÂÃ™Ë†Ã™â€  Ã™Æ’Ã˜Â§Ã˜Â´').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        newInvoiceSubTotal() { return this.newInvoice.items.reduce((sum, line) => sum + (line.quantity * line.price), 0); },
        newInvoiceTotal() { return this.newInvoiceSubTotal - (this.newInvoiceSubTotal * ((this.newInvoiceDiscount || 0) / 100)); },
        newReturnTotal() { return this.newReturn.items.reduce((sum, line) => sum + (line.quantity * line.price), 0); },
        totalRealizedProfit() {
            let profitFromInvoices = this.invoices.reduce((sum, inv) => sum + this.getInvoiceProfit(inv), 0);
            let lossFromReturns = this.returns.reduce((sum, ret) => sum + this.getInvoiceProfit(ret), 0);
            return profitFromInvoices - lossFromReturns;
        },
        allTransactions() {
            let txs = [];
            this.invoices.forEach(inv => txs.push({ date: inv.date, type: 'Ã™â€¦Ã˜Â¨Ã™Å Ã˜Â¹Ã˜Â§Ã˜Âª', ref: '#' + inv.id, amount: inv.total, details: 'Ã™ÂÃ˜Â§Ã˜ÂªÃ™Ë†Ã˜Â±Ã˜Â© Ã™â€žÃ™â‚¬ ' + this.getCustomerName(inv.customer_id), is_in: true }));
            this.returns.forEach(ret => txs.push({ date: ret.date, type: 'Ã™â€¦Ã˜Â±Ã˜ÂªÃ˜Â¬Ã˜Â¹', ref: '#' + ret.id, amount: ret.total, details: 'Ã™â€¦Ã˜Â±Ã˜ÂªÃ˜Â¬Ã˜Â¹ Ã™â€¦Ã™â€  ' + this.getCustomerName(ret.customer_id), is_in: false }));
            this.payments.forEach(pay => txs.push({ date: pay.date, type: 'Ã˜ÂªÃ˜Â­Ã˜ÂµÃ™Å Ã™â€ž', ref: '-', amount: pay.amount, details: 'Ã˜Â³Ã˜Â¯Ã˜Â§Ã˜Â¯ Ã™â€¦Ã™â€  ' + this.getCustomerName(pay.customer_id) + ' (' + (pay.method||'Ã™Æ’Ã˜Â§Ã˜Â´') + ')', is_in: true, is_cash: true }));
            return txs.sort((a, b) => new Date(b.date) - new Date(a.date));
        },
        filteredCashFlow() {
            if(!this.cashFlowMonthFilter) return this.allTransactions;
            return this.allTransactions.filter(tx => tx.date.startsWith(this.cashFlowMonthFilter));
        },
        availableItems() {
            return this.inventory.filter(i => i.quantity > 0);
        },
        lowStockItems() { return this.inventory.filter(i => i.quantity <= 2).sort((a,b) => a.quantity - b.quantity).slice(0, 5); },
        topSellingItems() {
            let salesMap = {};
            this.invoices.forEach(inv => {
                inv.items.forEach(line => { salesMap[line.item_id] = (salesMap[line.item_id] || 0) + line.quantity; });
            });
            let arr = Object.keys(salesMap).map(id => {
                return { id: id, name: this.getItemName(id), car_model: this.getItemCarModel(id), sold_qty: salesMap[id] }
            });
            return arr.sort((a,b) => b.sold_qty - a.sold_qty).slice(0, 5);
        }
    },
    methods: {
        saveData() {
            localStorage.setItem('almahaba_inventory', JSON.stringify(this.inventory));
            localStorage.setItem('almahaba_customers', JSON.stringify(this.customers));
            localStorage.setItem('almahaba_invoices', JSON.stringify(this.invoices));
            localStorage.setItem('almahaba_payments', JSON.stringify(this.payments));
            localStorage.setItem('almahaba_returns', JSON.stringify(this.returns));
        },
        importDistributionsExcel(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, {type: 'array'});
                    let newInvoicesCount = 0;
                    let missingItems = [];

                    for (const sheetName of workbook.SheetNames) {
                        const sheet = workbook.Sheets[sheetName];
                        const aoa = XLSX.utils.sheet_to_json(sheet, {header: 1, defval: ""});
                        
                        let headerRowIdx = -1;
                        let itemNameColIdx = -1;
                        let qtyColIdx = -1;
                        let carModelColIdx = -1;

                        for (let i = 0; i < aoa.length; i++) {
                            let sRow = aoa[i].map(cell => String(cell).trim());
                            let colS = sRow.findIndex(c => c.includes("Ã˜Â§Ã™â€žÃ˜ÂµÃ™â€ Ã™Â"));
                            let colQ = sRow.findIndex(c => c.includes("Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â¹Ã˜ÂªÃ™â€¦Ã˜Â¯"));
                            let colM = sRow.findIndex(c => c.includes("Ã˜Â§Ã™â€žÃ™â€¦Ã™Ë†Ã˜Â¯Ã™Å Ã™â€ž"));
                            
                            if (colS !== -1 && colQ !== -1) {
                                headerRowIdx = i;
                                itemNameColIdx = colS;
                                qtyColIdx = colQ;
                                carModelColIdx = colM;
                                break;
                            }
                        }

                        if (headerRowIdx === -1) continue;

                        let customerName = sheetName.trim();
                        let customer = this.customers.find(c => c.name === customerName);
                        if (!customer) {
                            customer = { id: Date.now().toString() + Math.random().toString().slice(2, 6), name: customerName, balance: 0 };
                            this.customers.push(customer);
                        }

                        let invoiceItems = [];
                        let invoiceSubtotal = 0;
                        let lastCarModel = '';

                        for (let i = headerRowIdx + 1; i < aoa.length; i++) {
                            let row = aoa[i];
                            if(!row) continue;
                            let itemName = row[itemNameColIdx] ? String(row[itemNameColIdx]).trim() : '';
                            let qtyRaw = row[qtyColIdx];
                            let qty = parseFloat(String(qtyRaw).replace(/[^\d.-]/g, ''));
                            
                            let currentCarModel = carModelColIdx !== -1 && row[carModelColIdx] ? String(row[carModelColIdx]).trim() : '';
                            if (currentCarModel) lastCarModel = currentCarModel; // Fallback to last seen car model for grouped items
                            let searchCarModel = currentCarModel || lastCarModel;

                            if (itemName && !isNaN(qty) && qty > 0 && !itemName.includes("Ã˜Â§Ã™â€žÃ™â€¦Ã™Ë†Ã˜Â¯Ã™Å Ã™â€ž") && !itemName.includes("Ã˜Â§Ã™â€žÃ˜ÂµÃ™â€ Ã™Â")) {
                                
                                let normalizeText = (text) => {
                                    if(!text) return "";
                                    return text.toString().toLowerCase().trim()
                                        .replace(/Ã˜Â©/g, 'Ã™â€¡')
                                        .replace(/[Ã˜Â£Ã˜Â¥Ã˜Â¢]/g, 'Ã˜Â§')
                                        .replace(/Ã™Å /g, 'Ã™â€°')
                                        .replace(/\s+/g, ' ');
                                };

                                let normName = normalizeText(itemName);
                                let normModel = normalizeText(searchCarModel);

                                let invItem = this.inventory.find(inv => {
                                    let invNormName = normalizeText(inv.name);
                                    let invNormModel = normalizeText(inv.car_model);
                                    return invNormName === normName && (normModel === '' || invNormModel === normModel || invNormModel.includes(normModel) || normModel.includes(invNormModel));
                                });

                                if (!invItem) {
                                    invItem = this.inventory.find(inv => normalizeText(inv.name) === normName);
                                }
                                
                                if (!invItem) {
                                    invItem = this.inventory.find(inv => normalizeText(inv.name).includes(normName) || normName.includes(normalizeText(inv.name)));
                                }

                                if (invItem) {
                                    invItem.quantity -= qty;
                                    let lineTotal = qty * invItem.sell_price;
                                    invoiceSubtotal += lineTotal;
                                    
                                    invoiceItems.push({
                                        item_id: invItem.id,
                                        quantity: qty,
                                        price: invItem.sell_price,
                                        cost_price: invItem.cost_price || 0
                                    });
                                } else {
                                    missingItems.push(itemName + " (" + searchCarModel + ")");
                                }
                            }
                        }

                        if (invoiceItems.length > 0) {
                            customer.balance += invoiceSubtotal;
                            let inv = { 
                                id: Date.now().toString().slice(-6) + Math.random().toString().slice(2,4), 
                                date: new Date().toISOString(), 
                                customer_id: customer.id, 
                                items: invoiceItems, 
                                subtotal: invoiceSubtotal,
                                discount: 0,
                                total: invoiceSubtotal 
                            };
                            this.invoices.push(inv);
                            newInvoicesCount++;
                        }
                    }
                    
                    this.saveData();
                    let msg = "Ã˜ÂªÃ™â€¦ Ã˜Â¥Ã™â€ Ã˜Â´Ã˜Â§Ã˜Â¡ " + newInvoicesCount + " Ã™ÂÃ™Ë†Ã˜Â§Ã˜ÂªÃ™Å Ã˜Â± Ã™â€žÃ˜Â¹Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â¡ Ã˜Â§Ã™â€žÃ˜ÂªÃ™Ë†Ã˜Â²Ã™Å Ã˜Â¹ Ã˜Â¨Ã™â€ Ã˜Â¬Ã˜Â§Ã˜Â­!\n";
                    if (missingItems.length > 0) {
                        msg += "\nÃ™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â©: Ã˜Â¨Ã˜Â¹Ã˜Â¶ Ã˜Â§Ã™â€žÃ˜Â£Ã˜ÂµÃ™â€ Ã˜Â§Ã™Â Ã™â€žÃ™â€¦ Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â§Ã™â€žÃ˜Â¹Ã˜Â«Ã™Ë†Ã˜Â± Ã˜Â¹Ã™â€žÃ™Å Ã™â€¡Ã˜Â§ Ã™ÂÃ™Å  Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â®Ã˜Â²Ã™â€  Ã™Ë†Ã˜ÂªÃ˜Â¬Ã˜Â§Ã™â€¡Ã™â€žÃ™â€¡Ã˜Â§:\n" + missingItems.join("Ã˜Å’ ");
                    }
                    alert(msg);
                    
                } catch(err) {
                    console.error(err);
                    alert("Ã˜Â­Ã˜Â¯Ã˜Â« Ã˜Â®Ã˜Â·Ã˜Â£ Ã˜Â£Ã˜Â«Ã™â€ Ã˜Â§Ã˜Â¡ Ã˜Â§Ã™â€žÃ˜Â§Ã˜Â³Ã˜ÂªÃ™Å Ã˜Â±Ã˜Â§Ã˜Â¯.");
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        },
        saveNewItem() {
            if (!this.newItem.name || this.newItem.cost_price == null) return alert("Ã™Å Ã˜Â±Ã˜Â¬Ã™â€° Ã˜Â¥Ã˜Â¯Ã˜Â®Ã˜Â§Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¨Ã™Å Ã˜Â§Ã™â€ Ã˜Â§Ã˜Âª Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â·Ã™â€žÃ™Ë†Ã˜Â¨Ã˜Â©");
            this.inventory.push({ id: Date.now().toString(), name: this.newItem.name, car_model: this.newItem.car_model, cost_price: Number(this.newItem.cost_price), sell_price: Number(this.newItem.sell_price), quantity: Number(this.newItem.quantity) });
            this.saveData();
            this.showAddItemModal = false;
            this.newItem = { name: '', car_model: '', cost_price: null, sell_price: null, quantity: null };
        },
        editItem(item) {
            this.editItemData = { ...item };
            this.showEditItemModal = true;
        },
        saveEditedItem() {
            if (!this.editItemData.name || this.editItemData.cost_price == null) return alert("Ã™Å Ã˜Â±Ã˜Â¬Ã™â€° Ã˜Â¥Ã˜Â¯Ã˜Â®Ã˜Â§Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¨Ã™Å Ã˜Â§Ã™â€ Ã˜Â§Ã˜Âª Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â·Ã™â€žÃ™Ë†Ã˜Â¨Ã˜Â©");
            let index = this.inventory.findIndex(i => i.id === this.editItemData.id);
            if (index !== -1) {
                this.inventory[index] = { 
                    ...this.inventory[index], 
                    name: this.editItemData.name, 
                    car_model: this.editItemData.car_model, 
                    cost_price: Number(this.editItemData.cost_price), 
                    sell_price: Number(this.editItemData.sell_price), 
                    quantity: Number(this.editItemData.quantity) 
                };
                this.saveData();
                this.showEditItemModal = false;
                alert("Ã˜ÂªÃ™â€¦ Ã˜ÂªÃ˜Â¹Ã˜Â¯Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜ÂµÃ™â€ Ã™Â Ã˜Â¨Ã™â€ Ã˜Â¬Ã˜Â§Ã˜Â­!");
            }
        },
        deleteItem(id) {
            if(confirm("Ã™â€¡Ã™â€ž Ã˜Â£Ã™â€ Ã˜Âª Ã™â€¦Ã˜ÂªÃ˜Â£Ã™Æ’Ã˜Â¯ Ã™â€¦Ã™â€  Ã™â€¦Ã˜Â³Ã˜Â­ Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ˜ÂµÃ™â€ Ã™ÂÃ˜Å¸")) {
                this.inventory = this.inventory.filter(i => i.id !== id);
                this.saveData();
            }
        },
        saveNewCustomer() {
            if (!this.newCustomer.name) return;
            this.customers.push({ id: Date.now().toString(), name: this.newCustomer.name, balance: 0 });
            this.saveData();
            this.showAddCustomerModal = false;
            this.newCustomer.name = '';
        },
        deleteCustomer(id) {
            let cust = this.customers.find(c => c.id === id);
            if (!cust) return;
            
            let hasTransactions = this.invoices.some(i => i.customer_id === id) || 
                                  this.payments.some(p => p.customer_id === id) || 
                                  this.returns.some(r => r.customer_id === id);
            
            if (cust.balance !== 0 || hasTransactions) {
                if(!confirm("Ã˜ÂªÃ™â€ Ã˜Â¨Ã™Å Ã™â€¡ Ã™â€¡Ã˜Â§Ã™â€¦ Ã˜Â¬Ã˜Â¯Ã˜Â§Ã™â€¹: Ã™â€¡Ã˜Â°Ã˜Â§ Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™Å Ã™â€ž (" + cust.name + ") Ã™â€žÃ™â€¡ Ã™ÂÃ™Ë†Ã˜Â§Ã˜ÂªÃ™Å Ã˜Â± Ã˜Â£Ã™Ë† Ã˜Â±Ã˜ÂµÃ™Å Ã˜Â¯ Ã˜Â¯Ã™Å Ã™Ë†Ã™â€  Ã˜Â£Ã™Ë† Ã™â€¦Ã˜Â¯Ã™ÂÃ™Ë†Ã˜Â¹Ã˜Â§Ã˜Âª Ã™â€¦Ã˜Â³Ã˜Â¬Ã™â€žÃ˜Â© Ã˜Â¹Ã™â€žÃ™â€° Ã˜Â§Ã™â€žÃ˜Â³Ã™Å Ã˜Â³Ã˜ÂªÃ™â€¦!\n\nÃ™â€¡Ã™â€ž Ã˜Â£Ã™â€ Ã˜Âª Ã™â€¦Ã˜ÂªÃ˜Â£Ã™Æ’Ã˜Â¯ Ã˜ÂªÃ™â€¦Ã˜Â§Ã™â€¦Ã˜Â§Ã™â€¹ Ã™â€¦Ã™â€  Ã™â€¦Ã˜Â³Ã˜Â­Ã™â€¡Ã˜Å¸ (Ã™â€¦Ã™â€žÃ˜Â§Ã˜Â­Ã˜Â¸Ã˜Â©: Ã˜Â³Ã˜ÂªÃ˜Â¸Ã™â€ž Ã™ÂÃ™Ë†Ã˜Â§Ã˜ÂªÃ™Å Ã˜Â±Ã™â€¡ Ã˜Â§Ã™â€žÃ™â€šÃ˜Â¯Ã™Å Ã™â€¦Ã˜Â© Ã˜ÂªÃ˜Â¸Ã™â€¡Ã˜Â± Ã˜Â¨Ã˜Â§Ã˜Â³Ã™â€¦ 'Ã˜Â¹Ã™â€¦Ã™Å Ã™â€ž Ã˜ÂºÃ™Å Ã˜Â± Ã™â€¦Ã˜Â¹Ã˜Â±Ã™Ë†Ã™Â')")) return;
            } else {
                if(!confirm("Ã™â€¡Ã™â€ž Ã˜Â£Ã™â€ Ã˜Âª Ã™â€¦Ã˜ÂªÃ˜Â£Ã™Æ’Ã˜Â¯ Ã™â€¦Ã™â€  Ã™â€¦Ã˜Â³Ã˜Â­ Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™Å Ã™â€ž: " + cust.name + "Ã˜Å¸")) return;
            }
            
            this.customers = this.customers.filter(c => c.id !== id);
            this.saveData();
            alert("Ã˜ÂªÃ™â€¦ Ã™â€¦Ã˜Â³Ã˜Â­ Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™Å Ã™â€ž Ã˜Â¨Ã™â€ Ã˜Â¬Ã˜Â§Ã˜Â­.");
        },
        openPaymentModal(cust) { this.activeCustomerForPayment = cust; this.paymentAmount = null; this.paymentMethod = 'Ã™Æ’Ã˜Â§Ã˜Â´'; this.showPaymentModal = true; },
        savePayment() {
            if (!this.paymentAmount || this.paymentAmount <= 0) return;
            let cust = this.customers.find(c => c.id === this.activeCustomerForPayment.id);
            if (cust) {
                cust.balance -= this.paymentAmount;
                this.payments.push({ id: Date.now().toString(), customer_id: cust.id, amount: this.paymentAmount, method: this.paymentMethod, date: new Date().toISOString() });
            }
            this.saveData();
            this.showPaymentModal = false;
        },
        saveInvoice() {
            if (!this.newInvoice.customer_id) return alert("???? ?????? ????");
            if (this.newInvoice.items.length === 0) return alert("???????? ?????");
            let subtotal = this.newInvoiceSubTotal;
            let total = this.newInvoiceTotal;
            this.newInvoice.items.forEach(line => { let item = this.inventory.find(i => i.id === line.item_id); if(item) { item.quantity -= line.quantity; } });
            
            let cust = this.customers.find(c => c.id === this.newInvoice.customer_id);
            let invId = Date.now().toString().slice(-6);
            if (cust) { 
                cust.balance += total; 
                if (this.newInvoicePaid > 0) {
                    this.payments.push({ 
                        id: Date.now().toString(), 
                        customer_id: cust.id, 
                        amount: this.newInvoicePaid, 
                        method: this.newInvoicePaymentMethod, 
                        date: new Date().toISOString(), 
                        description: "???? ?? ?????? #" + invId 
                    });
                    cust.balance -= this.newInvoicePaid;
                }
            }
            let inv = { 
                id: invId, 
                date: new Date().toISOString(), 
                customer_id: this.newInvoice.customer_id, 
                items: [...this.newInvoice.items], 
                subtotal: subtotal, 
                discount: (this.newInvoiceDiscount || 0), 
                total: total,
                paid: (this.newInvoicePaid || 0),
                payment_method: this.newInvoicePaymentMethod
            };
            this.invoices.push(inv); this.saveData();
            this.activeInvoice = inv; this.currentTab = 'print_invoice';
            this.newInvoice = { customer_id: '', items: [] };
            this.newInvoiceDiscount = 0;
            this.newInvoicePaid = 0;
            this.newInvoicePaymentMethod = '???';
        },
        viewInvoice(inv) { this.activeInvoice = inv; this.currentTab = 'print_invoice'; },
        deleteInvoice(invId) {
            if(!confirm("Ã™â€¡Ã™â€ž Ã˜Â£Ã™â€ Ã˜Âª Ã™â€¦Ã˜ÂªÃ˜Â£Ã™Æ’Ã˜Â¯ Ã™â€¦Ã™â€  Ã˜Â¥Ã™â€žÃ˜ÂºÃ˜Â§Ã˜Â¡ Ã™Ë†Ã˜Â­Ã˜Â°Ã™Â Ã™â€¡Ã˜Â°Ã™â€¡ Ã˜Â§Ã™â€žÃ™ÂÃ˜Â§Ã˜ÂªÃ™Ë†Ã˜Â±Ã˜Â©Ã˜Å¸ (Ã˜Â³Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â±Ã˜Â¬Ã˜Â§Ã˜Â¹ Ã˜Â§Ã™â€žÃ˜Â¨Ã˜Â¶Ã˜Â§Ã˜Â¹Ã˜Â© Ã™â€žÃ™â€žÃ™â€¦Ã˜Â®Ã˜Â²Ã™â€  Ã™Ë†Ã˜Â®Ã˜ÂµÃ™â€¦ Ã™â€šÃ™Å Ã™â€¦Ã˜ÂªÃ™â€¡Ã˜Â§ Ã™â€¦Ã™â€  Ã™â€¦Ã˜Â¯Ã™Å Ã™Ë†Ã™â€ Ã™Å Ã˜Â© Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™Å Ã™â€ž)")) return;
            
            let index = this.invoices.findIndex(inv => inv.id === invId);
            if (index === -1) return;
            let inv = this.invoices[index];
    
            // Revert Inventory
            inv.items.forEach(line => {
                let item = this.inventory.find(i => i.id === line.item_id);
                if (item) {
                    item.quantity += line.quantity;
                }
            });
    
            // Revert Customer Balance
            let cust = this.customers.find(c => c.id === inv.customer_id);
            if (cust) {
                cust.balance -= inv.total;
            }
    
            // Remove Invoice
            this.invoices.splice(index, 1);
            this.saveData();
            alert("Ã˜ÂªÃ™â€¦ Ã˜Â¥Ã™â€žÃ˜ÂºÃ˜Â§Ã˜Â¡ Ã˜Â§Ã™â€žÃ™ÂÃ˜Â§Ã˜ÂªÃ™Ë†Ã˜Â±Ã˜Â© Ã˜Â¨Ã™â€ Ã˜Â¬Ã˜Â§Ã˜Â­ Ã™Ë†Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â±Ã˜Â¯Ã˜Â§Ã˜Â¯ Ã˜Â§Ã™â€žÃ˜Â¨Ã˜Â¶Ã˜Â§Ã˜Â¹Ã˜Â© Ã™Ë†Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â¯Ã™Å Ã™Ë†Ã™â€ Ã™Å Ã˜Â©!");
        },
        downloadPDF() {
            const element = document.getElementById('invoice-content');
            setTimeout(() => {
                const opt = { margin: 0.2, filename: 'Ã™ÂÃ˜Â§Ã˜ÂªÃ™Ë†Ã˜Â±Ã˜Â©_Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â­Ã˜Â¨Ã˜Â©_' + this.activeInvoice.id + '.pdf', image: { type: 'jpeg', quality: 0.98 }, pagebreak: { mode: ['css', 'legacy'] }, html2canvas: { scale: 1.5, useCORS: true, logging: false, scrollY: 0 }, jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' } };
                html2pdf().set(opt).from(element).save();
            }, 100);
        },

        addSpecificItemToReturn(item) {
            if (this.selectedItemReturnQty <= 0) this.selectedItemReturnQty = 1;
            let existingLine = this.newReturn.items.find(line => line.item_id === item.id);
            if (existingLine) {
                existingLine.quantity += this.selectedItemReturnQty;
            } else {
                this.newReturn.items.push({ item_id: item.id, quantity: this.selectedItemReturnQty, price: item.sell_price, cost_price: item.cost_price });
            }
            this.returnSearchQuery = '';
            this.selectedItemReturnQty = 1;
            this.showReturnDropdown = false;
        },
        addItemToReturn() {
            if (!this.selectedItemForReturn || this.selectedItemReturnQty <= 0) return;
            let item = this.inventory.find(i => i.id === this.selectedItemForReturn);
            if(item) this.addSpecificItemToReturn(item);
        });
            this.selectedItemForReturn = ''; this.selectedItemReturnQty = 1; this.returnSearchQuery = '';
        },
        saveReturn() {
            if (!this.newReturn.customer_id) return alert("Ã™Å Ã˜Â±Ã˜Â¬Ã™â€° Ã˜Â§Ã˜Â®Ã˜ÂªÃ™Å Ã˜Â§Ã˜Â± Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™Å Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â°Ã™Å  Ã˜Â§Ã˜Â³Ã˜ÂªÃ˜Â±Ã˜Â¬Ã˜Â¹ Ã˜Â§Ã™â€žÃ˜Â¨Ã˜Â¶Ã˜Â§Ã˜Â¹Ã˜Â©");
            if (this.newReturn.items.length === 0) return alert("Ã™â€žÃ˜Â§ Ã™Å Ã™Ë†Ã˜Â¬Ã˜Â¯ Ã˜Â£Ã˜ÂµÃ™â€ Ã˜Â§Ã™Â Ã™ÂÃ™Å  Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã˜ÂªÃ˜Â¬Ã˜Â¹");
            let total = this.newReturnTotal;
            this.newReturn.items.forEach(line => { let item = this.inventory.find(i => i.id === line.item_id); if(item) { item.quantity += line.quantity; } });
            let cust = this.customers.find(c => c.id === this.newReturn.customer_id);
            if (cust) { cust.balance -= total; }
            let ret = { id: invId, date: new Date().toISOString(), customer_id: this.newReturn.customer_id, items: [...this.newReturn.items], total: total };
            this.returns.push(ret); this.saveData();
            this.currentTab = 'returns'; this.newReturn = { customer_id: '', items: [] };
            alert("Ã˜ÂªÃ™â€¦ Ã˜Â­Ã™ÂÃ˜Â¸ Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã˜ÂªÃ˜Â¬Ã˜Â¹ Ã˜Â¨Ã™â€ Ã˜Â¬Ã˜Â§Ã˜Â­! Ã˜Â²Ã˜Â§Ã˜Â¯Ã˜Âª Ã˜Â§Ã™â€žÃ™Æ’Ã™â€¦Ã™Å Ã˜Â© Ã™ÂÃ™Å  Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â®Ã˜Â²Ã™â€  Ã™Ë†Ã˜ÂªÃ™â€¦ Ã˜Â§Ã™â€žÃ˜Â®Ã˜ÂµÃ™â€¦ Ã™â€¦Ã™â€  Ã˜Â­Ã˜Â³Ã˜Â§Ã˜Â¨ Ã˜Â§Ã™â€žÃ˜Â¹Ã™â€¦Ã™Å Ã™â€ž.");
        },

        importExcel(event) {
            const file = event.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, {type: 'array'});
                    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                    const jsonData = XLSX.utils.sheet_to_json(firstSheet, {header: "A", defval: ""});
                    
                    let newInventory = [];
                    let importedCount = 0;
                    
                    for(let i=0; i<jsonData.length; i++) {
                        let row = jsonData[i];
                        if(i === 0 && row["B"] && row["B"].toString().includes("Ã˜Â§Ã˜Â³Ã™â€¦")) continue;
                        
                        let parseNum = (val) => {
                            if(!val) return 0;
                            let str = val.toString().replace(/[Ã™Â -Ã™Â©]/g, d => "Ã™Â Ã™Â¡Ã™Â¢Ã™Â£Ã™Â¤Ã™Â¥Ã™Â¦Ã™Â§Ã™Â¨Ã™Â©".indexOf(d));
                            let num = parseFloat(str.replace(/[^0-9.]/g, ''));
                            return isNaN(num) ? 0 : num;
                        };

                        let name = row["B"] ? row["B"].toString().trim() : '';
                        if(!name) continue; 
                        
                        let sell = row["A"] ? parseNum(row["A"]) : 0;
                        let car_model = row["D"] ? row["D"].toString().trim() : '';
                        let qty = row["E"] ? parseNum(row["E"]) : 0;
                        let cost = row["G"] ? parseNum(row["G"]) : 0;
                        
                        newInventory.push({ 
                            id: Date.now().toString() + Math.random().toString().slice(2, 6), 
                            name: name, 
                            car_model: car_model, 
                            cost_price: cost, 
                            sell_price: sell, 
                            quantity: qty 
                        });
                        importedCount++;
                    }
                    
                    if (importedCount > 0) {
                        this.inventory = newInventory;
                        this.saveData();
                        alert("Ã˜ÂªÃ™â€¦ Ã˜Â§Ã˜Â³Ã˜ÂªÃ™Å Ã˜Â±Ã˜Â§Ã˜Â¯ Ã˜Â§Ã™â€žÃ˜Â´Ã™Å Ã˜Âª Ã™Æ’Ã™â€¦Ã˜Â§ Ã™â€¡Ã™Ë† Ã˜Â¨Ã˜Â§Ã™â€žÃ˜Â¶Ã˜Â¨Ã˜Â·! Ã˜Â¥Ã˜Â¬Ã™â€¦Ã˜Â§Ã™â€žÃ™Å  Ã˜Â§Ã™â€žÃ˜Â£Ã˜ÂµÃ™â€ Ã˜Â§Ã™Â: " + importedCount);
                    } else {
                        alert("Ã™â€žÃ™â€¦ Ã™Å Ã˜ÂªÃ™â€¦ Ã˜Â§Ã™â€žÃ˜Â¹Ã˜Â«Ã™Ë†Ã˜Â± Ã˜Â¹Ã™â€žÃ™â€° Ã˜Â¨Ã™Å Ã˜Â§Ã™â€ Ã˜Â§Ã˜Âª Ã˜ÂµÃ˜Â§Ã™â€žÃ˜Â­Ã˜Â© Ã™ÂÃ™Å  Ã˜Â§Ã™â€žÃ˜Â´Ã™Å Ã˜Âª Ã˜Â§Ã™â€žÃ™â€¦Ã˜Â±Ã™ÂÃ™Ë†Ã˜Â¹.");
                    }
                } catch(err) {
                    console.error(err);
                    alert("Ã˜Â­Ã˜Â¯Ã˜Â« Ã˜Â®Ã˜Â·Ã˜Â£ Ã˜Â£Ã˜Â«Ã™â€ Ã˜Â§Ã˜Â¡ Ã˜Â§Ã™â€žÃ˜Â§Ã˜Â³Ã˜ÂªÃ™Å Ã˜Â±Ã˜Â§Ã˜Â¯.");
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        }
    },
    mounted() {
        if (!localStorage.getItem('almahaba_v9_alert_shown')) {
            alert("Ã˜ÂªÃ™â€¦ Ã˜Â¥Ã˜Â·Ã™â€žÃ˜Â§Ã™â€š Ã˜Â§Ã™â€žÃ™â€ Ã˜Â³Ã˜Â®Ã˜Â© Ã˜Â§Ã™â€žÃ˜Â§Ã˜Â­Ã˜ÂªÃ˜Â±Ã˜Â§Ã™ÂÃ™Å Ã˜Â© Ã™â€¦Ã™â€  Ã˜Â§Ã™â€žÃ™â€ Ã˜Â¸Ã˜Â§Ã™â€¦! Ã˜Â§Ã™â€žÃ˜Â¨Ã™Å Ã˜Â§Ã™â€ Ã˜Â§Ã˜Âª Ã˜ÂªÃ˜Â¹Ã™â€¦Ã™â€ž Ã˜Â§Ã™â€žÃ˜Â¢Ã™â€  Ã˜Â¨Ã˜Â´Ã™Æ’Ã™â€ž Ã™â€¦Ã˜Â«Ã˜Â§Ã™â€žÃ™Å  Ã™Ë†Ã˜ÂªÃ™â€žÃ™â€šÃ˜Â§Ã˜Â¦Ã™Å .");
            localStorage.setItem('almahaba_v9_alert_shown', 'true');
        }
    }
}).mount('#app');









