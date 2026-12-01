const { createApp } = Vue;

createApp({
    data() {
        let savedInv = null;
        try {
            const raw = localStorage.getItem('almahaba_inventory');
            if (raw) savedInv = JSON.parse(raw);
        } catch(e) { 
            console.error("Error reading saved inventory:", e); 
        }
        
        // نظام إدارة واسترجاع الأسعار الأصلية مع دعم الزيادة والإلغاء الحر
        try {
            const priceSystemReset = localStorage.getItem('almahaba_price_system_v5_reset');
            if (!priceSystemReset) {
                // استرجاع الأسعار الأصلية الأساسية لكافة الأصناف من hardcodedInventory
                let origMap = {};
                if (Array.isArray(hardcodedInventory)) {
                    hardcodedInventory.forEach(item => {
                        const key = (item.name || '').trim() + '|' + (item.car_model || '').trim();
                        origMap[key] = item.sell_price;
                    });
                }

                if (Array.isArray(savedInv) && savedInv.length > 0) {
                    savedInv.forEach(item => {
                        const key = (item.name || '').trim() + '|' + (item.car_model || '').trim();
                        const origPrice = origMap[key] != null ? origMap[key] : (item.original_sell_price || item.sell_price);
                        item.sell_price = origPrice;
                        item.original_sell_price = origPrice;
                    });
                } else {
                    savedInv = JSON.parse(JSON.stringify(hardcodedInventory));
                }

                localStorage.setItem('almahaba_inventory', JSON.stringify(savedInv));
                localStorage.setItem('almahaba_active_increase_pct', '0');
                localStorage.setItem('almahaba_price_system_v5_reset', 'true');
                localStorage.removeItem('almahaba_price_increase_10pct_applied_v1');
            }
        } catch(e) {
            console.error("Error resetting prices to original baseline:", e);
        }

        if (!savedInv || !Array.isArray(savedInv) || savedInv.length === 0) {
            savedInv = JSON.parse(JSON.stringify(hardcodedInventory));
            localStorage.setItem('almahaba_inventory', JSON.stringify(savedInv));
        }

        return {
            currentTab: 'dashboard',
            inventory: savedInv,
            customers: JSON.parse(localStorage.getItem('almahaba_customers') || '[]'),
            invoices: JSON.parse(localStorage.getItem('almahaba_invoices') || '[]'),
            payments: JSON.parse(localStorage.getItem('almahaba_payments') || '[]'),
            returns: JSON.parse(localStorage.getItem('almahaba_returns') || '[]'),
            expenses: JSON.parse(localStorage.getItem('almahaba_expenses') || '[]'),
            financialSettings: (function() {
                try {
                    const raw = localStorage.getItem('almahaba_financial_settings');
                    if (raw) return JSON.parse(raw);
                } catch(e) {}
                return {
                    initialCapital: null,
                    initialCash: 0,
                    fixedAssets: 0,
                    annualDepreciation: 0,
                    ownerDrawings: 0,
                    shortTermLoans: 0,
                    longTermLoans: 0,
                    unpaidTaxes: 0,
                    payables: 0
                };
            })(),
            
            searchQuery: '', inventoryCarModelFilter: '', showLossItemsOnly: false, analyticsCarModelFilter: '', overviewCarModelFilter: '',
            activePriceIncreasePct: Number(localStorage.getItem('almahaba_active_increase_pct') || 0),
            showPriceAdjustmentModal: false,
            customIncreaseInputPct: 10,
            showInflationShieldModal: false,
            inflationRate: 0,
            inflationCarModelFilter: '',
            inflationRiskFilterOnly: 'all',
            showAddItemModal: false,
            newItem: { name: '', car_model: '', cost_price: null, sell_price: null, quantity: null },
            
            showEditItemModal: false,
            editItemData: { id: '', name: '', car_model: '', cost_price: null, sell_price: null, quantity: null, netSold: 0 },
            showItemSalesHistoryModal: false,
            activeItemForHistory: null,
            
            showAddCustomerModal: false,
            newCustomer: { name: '' },
            
            showPaymentModal: false,
            activeCustomerForPayment: null,
            paymentAmount: null,
            paymentMethod: 'كاش',
            paymentDate: new Date().toISOString().slice(0, 10),
            paymentNotes: '',

            showEditPaymentModal: false,
            editPaymentData: {
                id: '',
                customer_id: '',
                amount: null,
                method: 'كاش',
                date: '',
                description: ''
            },

            showPaymentsListModal: false,
            paymentsSearchQuery: '',
            paymentsFilterMethod: '',

            activeCustomerStatement: null,
            customerTransactions: [],
            cashFlowMonthFilter: new Date().toISOString().slice(0, 7), // YYYY-MM
            
            newInvoice: { customer_id: '', items: [] },
            newInvoiceDiscount: 0,
            newInvoiceDiscountType: 'percent', // 'percent' or 'amount'
            newInvoicePaid: 0,
            newInvoicePaymentMethod: 'كاش',
            invoiceSearchQuery: '', selectedCarModelFilter: '',
            selectedItemForInvoice: '',
            selectedItemQty: 1,
            showInvoiceDropdown: false,
            showReturnDropdown: false,
            activeInvoice: null,
            stagnantSearchQuery: '',
            showAllStagnant: false,

            newReturn: { customer_id: '', invoice_id: '', items: [] },
            returnSearchQuery: '',
            selectedItemForReturn: '',
            selectedItemReturnQty: 1,

            // Expenses state
            newExpense: {
                date: new Date().toISOString().slice(0, 10),
                category: 'نقل ومشال وبضاعة',
                amount: null,
                notes: '',
                payment_method: 'كاش'
            },
            expenseSearchQuery: '',
            expenseCategoryFilter: '',
            expenseMonthFilter: '',
            expenseCategories: [
                'نقل ومشال وبضاعة',
                'إيجار المخزن / المحل',
                'كهرباء ومياه وخدمات',
                'رواتب وعمالة وإكراميات',
                'بوفيه ونظافة ومستلزمات',
                'صيانة وتجهيزات مخزن',
                'إنترنت وموبايل واتصالات',
                'مصاريف نثرية أخرى'
            ],

            // Financial Statements & Setup state
            showFinancialSettingsModal: false,
            activeFinancialStatementTab: 'all_in_one', // 'all_in_one', 'income', 'balance_sheet', 'cash_flow'
            financialStatementYearFilter: '',

            // Operations Research & Smart Sourcing (بحوث العمليات وإدارة التوريد الذكي)
            activeOrSubTab: 'purchase_plan', // 'purchase_plan', 'reorder_radar', 'pareto_abc', 'cash_bridge', 'balance_plan'
            orSettings: {
                leadTimeDays: 70, // الطلبية بتأخذ من شهرين لشهرين ونص (متوسط 70 يوم)
                
                // ميزانية أوردر الصين المستهدفة (مثلاً 3,000,000 ج.م)
                targetChinaBudget: 3000000,
                budgetMode: 'china_only', // 'china_only' (الـ 3 مليون لبضاعة الصين فقط) أو 'landed_total' (شاملة الشحن والجمارك واصلة للمخزن)

                // 1. مقدم المورد بالصين (نسبة % أو مبلغ ثابت Amount)
                downPaymentType: 'amount', // الافتراضي 'amount' (مبلغ ثابت ج.م) أو 'percent'
                downPaymentPct: 33, // في حال النسبة
                downPaymentAmount: 1000000, // في حال المبلغ الثابت (مثلاً مليون جنيه مقدم من أصل 3 مليون)

                // 2. مساحة الشحن والجمارك والمصاريف عموماً (نقل، تخليص، إلخ)
                logisticsCostType: 'percent', // 'percent' (نسبة فوق سعر الصين) أو 'amount' (مبلغ مقطوع إجمالي)
                logisticsCostPct: 20, // نسبة الشحن والجمارك والنقل التقديرية (افتراضي 20%)
                logisticsCostAmount: 600000, // مبلغ إجمالي للشحن والجمارك في حال المبلغ المقطوع

                safetyBufferDays: 15, // هامش أمان إضافي للتأخيرات (15 يوم)
                customerCycleDays: 30, // سداد فواتير العملاء بحد أقصى شهر (4 دفعات أسبوعية)
                availableCash: 1000000, // الكاش المتاح لدفع المقدم
                growthStrategy: 'balanced', // 'balanced' (توسع متوازن بهامش تنافسي), 'fast' (انتشار سريع), 'conservative' (حذر)
                targetCoverageDays: 100, // مدة التغطية المستهدفة (70 يوم انتظار + 30 يوم مخزون تالي)
                carModelFilter: '',
                statusFilter: 'all', // 'all', 'stockout', 'critical', 'warning', 'safe', 'dead'
                searchQuery: '',
                customOrderOverrides: {}, // { [itemId]: number } تعديل الكميات المعتمدة
                customChinaPriceOverrides: {}, // { [itemId]: number } تعديل سعر الشراء من الصين لكل صنف
                collectionTargetWeeks: 2, // عدد أسابيع التحصيل المخصصة لتمويل دفعة المقدم (1 إلى 4)
                liquidationTargetPct: 30, // نسبة تسييل البضاعة الراكدة المستهدفة (30% افتراضياً)
                selectedPhaseFilter: 'all' // 'all', 'phase1', 'phase2'
            }
        }
    },
    computed: {
        filteredInventory() {
            let filtered = this.inventory;
            if (this.inventoryCarModelFilter) {
                filtered = filtered.filter(i => i.car_model === this.inventoryCarModelFilter);
            }
            if (this.showLossItemsOnly) {
                filtered = filtered.filter(i => Number(i.cost_price) >= Number(i.sell_price));
            }
            if (this.searchQuery) {
                let q = this.searchQuery.toLowerCase();
                filtered = filtered.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.car_model && i.car_model.toLowerCase().includes(q)));
            }
            return filtered;
        },
        filteredInvoiceItems() {
            let filtered = this.inventory;
            if (this.selectedCarModelFilter) {
                filtered = filtered.filter(i => i.car_model === this.selectedCarModelFilter);
            }
            if (this.invoiceSearchQuery) {
                let q = this.invoiceSearchQuery.toLowerCase();
                filtered = filtered.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.car_model && i.car_model.toLowerCase().includes(q)));
            }
            return filtered.slice(0, 30);
        },
        uniqueCarModels() {
            let models = new Set();
            this.inventory.forEach(i => { if(i.car_model && i.car_model.trim() !== "") models.add(i.car_model) });
            return Array.from(models).sort();
        },
        filteredReturnItems() {
            if (!this.returnSearchQuery) return this.inventory.slice(0, 30);
            let q = this.returnSearchQuery.toLowerCase();
            return this.inventory.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.car_model && i.car_model.toLowerCase().includes(q))).slice(0, 30);
        },
        dashboardMetrics() {
            const filterModel = this.overviewCarModelFilter;
            
            // 1. Current remaining inventory
            let filteredInv = this.inventory;
            if (filterModel) {
                filteredInv = filteredInv.filter(i => i.car_model === filterModel);
            }
            
            let remainingQty = filteredInv.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
            let remainingCost = filteredInv.reduce((sum, item) => sum + ((Number(item.quantity) || 0) * (Number(item.cost_price) || 0)), 0);
            let remainingSell = filteredInv.reduce((sum, item) => sum + ((Number(item.quantity) || 0) * (Number(item.sell_price) || 0)), 0);
            let remainingProfit = remainingSell - remainingCost;

            // 2. Sold items from invoices & returns
            let soldQty = 0;
            let soldCost = 0;
            let soldRevenue = 0;
            let soldProfit = 0;

            this.invoices.forEach(inv => {
                const discountRate = this.getInvoiceEffectiveDiscountRate(inv);
                inv.items.forEach(line => {
                    const carModel = this.getItemCarModel(line.item_id, line);
                    if (filterModel && carModel !== filterModel) return;

                    const qty = Number(line.quantity) || 0;
                    const price = Number(line.price) || 0;
                    let itemObj = this.getItem(line.item_id);
                    const cost = (line.cost_price !== undefined && line.cost_price !== null && !isNaN(Number(line.cost_price)))
                        ? Number(line.cost_price)
                        : (itemObj ? (Number(itemObj.cost_price) || 0) : 0);

                    let lineRev = (qty * price) * (1 - discountRate);
                    let lineProfit = lineRev - (qty * cost);

                    soldQty += qty;
                    soldCost += qty * cost;
                    soldRevenue += lineRev;
                    soldProfit += lineProfit;
                });
            });

            this.returns.forEach(ret => {
                let inv = ret.invoice_id ? this.invoices.find(i => i.id === ret.invoice_id) : null;
                let retDiscountRate = inv ? this.getInvoiceEffectiveDiscountRate(inv) : 0;
                ret.items.forEach(line => {
                    const carModel = this.getItemCarModel(line.item_id, line);
                    if (filterModel && carModel !== filterModel) return;

                    const qty = Number(line.quantity) || 0;
                    const price = Number(line.price) || 0;
                    let itemObj = this.getItem(line.item_id);
                    const cost = (line.cost_price !== undefined && line.cost_price !== null && !isNaN(Number(line.cost_price)))
                        ? Number(line.cost_price)
                        : (itemObj ? (Number(itemObj.cost_price) || 0) : 0);

                    let lineRev = (qty * price) * (1 - retDiscountRate);
                    let lineProfit = lineRev - (qty * cost);

                    soldQty -= qty;
                    soldCost -= qty * cost;
                    soldRevenue -= lineRev;
                    soldProfit -= lineProfit;
                });
            });

            soldQty = Math.max(0, soldQty);
            soldCost = Math.max(0, soldCost);
            soldRevenue = Math.max(0, soldRevenue);

            // 3. Total Lifecycle (المباع + المتبقي)
            let totalQty = remainingQty + soldQty;
            let totalCost = remainingCost + soldCost;
            let totalSell = remainingSell + soldRevenue;
            let totalProfit = remainingProfit + soldProfit;

            return {
                totalQty,
                totalCost,
                totalSell,
                totalProfit,
                soldQty,
                soldCost,
                soldRevenue,
                soldProfit,
                remainingQty,
                remainingCost,
                remainingSell,
                remainingProfit
            };
        },
        filteredOverviewInventory() {
            if (!this.overviewCarModelFilter) return this.inventory;
            return this.inventory.filter(i => i.car_model === this.overviewCarModelFilter);
        },
        totalItemsQuantity() { return this.dashboardMetrics.remainingQty; },
        totalCostValue() { return this.dashboardMetrics.remainingCost; },
        totalSellValue() { return this.dashboardMetrics.remainingSell; },
        totalCustomerDebts() { return this.customers.reduce((sum, cust) => sum + (Number(cust.balance) || 0), 0); },
        totalPaymentsReceived() { return this.payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalCash() { return this.payments.filter(p => !p.method || p.method === 'كاش').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalVisa() { return this.payments.filter(p => p.method === 'فيزا').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalInstaPay() { return this.payments.filter(p => p.method === 'انستا باي').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        totalVCash() { return this.payments.filter(p => p.method === 'فودافون كاش').reduce((sum, p) => sum + (Number(p.amount) || 0), 0); },
        customerStatementSummary() {
            const txs = this.customerTransactions || [];
            const totalDebit = txs.reduce((s, tx) => s + (Number(tx.debit) || 0), 0);
            const totalCredit = txs.reduce((s, tx) => s + (Number(tx.credit) || 0), 0);
            const finalBalance = txs.length > 0 ? txs[txs.length - 1].balance : (Number(this.activeCustomerStatement?.balance) || 0);
            const invoicesCount = txs.filter(tx => tx.type === 'فاتورة مبيعات').length;
            const paymentsCount = txs.filter(tx => tx.type === 'سداد دفعة').length;
            const returnsCount = txs.filter(tx => tx.type === 'مرتجع مبيعات').length;
            return {
                totalDebit,
                totalCredit,
                finalBalance,
                invoicesCount,
                paymentsCount,
                returnsCount,
                totalCount: txs.length
            };
        },
        newInvoiceSubTotal() { return this.newInvoice.items.reduce((sum, line) => sum + (line.quantity * line.price), 0); },
        newInvoiceDiscountAmount() {
            let sub = Number(this.newInvoiceSubTotal) || 0;
            let val = Number(this.newInvoiceDiscount) || 0;
            if (val <= 0 || sub <= 0) return 0;
            if (this.newInvoiceDiscountType === 'amount') {
                return Math.min(sub, Math.max(0, val));
            } else {
                let pct = Math.min(100, Math.max(0, val));
                return Math.round((sub * pct) / 100);
            }
        },
        newInvoiceDiscountPercent() {
            let sub = Number(this.newInvoiceSubTotal) || 0;
            let discAmt = this.newInvoiceDiscountAmount;
            if (sub <= 0 || discAmt <= 0) return 0;
            return Number(((discAmt / sub) * 100).toFixed(2));
        },
        newInvoiceTotal() {
            let sub = Number(this.newInvoiceSubTotal) || 0;
            return Math.max(0, Math.round(sub - this.newInvoiceDiscountAmount));
        },
        newReturnTotal() { return this.newReturn.items.reduce((sum, line) => sum + (line.quantity * line.price), 0); },
        totalRealizedRevenue() { return this.dashboardMetrics.soldRevenue; },
        totalRealizedProfit() { return this.dashboardMetrics.soldProfit; },
        allTransactions() {
            let txs = [];
            this.invoices.forEach(inv => txs.push({ date: inv.date, type: "مبيعات", ref: "#" + inv.id, amount: inv.total, details: "فاتورة لـ " + this.getCustomerName(inv.customer_id), is_in: true }));
            this.returns.forEach(ret => txs.push({ date: ret.date, type: "مرتجع", ref: "#" + ret.id, amount: ret.total, details: "مرتجع من " + this.getCustomerName(ret.customer_id), is_in: false }));
            this.payments.forEach(pay => txs.push({ id: pay.id, date: pay.date, type: "تحصيل", ref: "-", amount: pay.amount, details: "سداد من " + this.getCustomerName(pay.customer_id) + " (" + (pay.method||"كاش") + ")", is_in: true, is_cash: true, is_payment: true, raw_payment: pay }));
            this.expenses.forEach(exp => txs.push({ id: exp.id, date: exp.date, type: "مصروفات", ref: exp.category, amount: Number(exp.amount) || 0, details: exp.category + (exp.notes ? ' - ' + exp.notes : '') + ' (' + (exp.payment_method || 'كاش') + ')', is_in: false, is_cash: true, is_expense: true, raw_expense: exp }));
            return txs.sort((a, b) => new Date(b.date) - new Date(a.date));
        },
        filteredCashFlow() {
            if(!this.cashFlowMonthFilter) return this.allTransactions;
            return this.allTransactions.filter(tx => tx.date.startsWith(this.cashFlowMonthFilter));
        },
        availableItems() {
            return this.inventory.filter(i => i.quantity > 0);
        },
        filteredAvailableItems() {
            let filtered = this.availableItems;
            if (this.inventoryCarModelFilter) {
                filtered = filtered.filter(i => i.car_model === this.inventoryCarModelFilter);
            }
            if (this.searchQuery) {
                let q = this.searchQuery.toLowerCase();
                filtered = filtered.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.car_model && i.car_model.toLowerCase().includes(q)));
            }
            return filtered;
        },
        itemAnalytics() {
            const modelFilter = (this.analyticsCarModelFilter || '').trim();
            
            // Map of all inventory items keyed by normalized string ID and name
            const stats = {};
            const nameModelMap = {};
            const nameMap = {};

            this.inventory.forEach(item => {
                const idKey = String(item.id !== undefined && item.id !== null ? item.id : '').trim();
                const statItem = {
                    item: item,
                    soldQty: 0,
                    returnedQty: 0,
                    netSoldQty: 0,
                    revenue: 0,
                    cost: 0,
                    profit: 0
                };
                if (idKey) stats[idKey] = statItem;
                
                const nKey = (item.name || '').trim().toLowerCase();
                const mKey = (item.car_model || '').trim().toLowerCase();
                if (nKey && mKey) nameModelMap[`${nKey}___${mKey}`] = statItem;
                if (nKey && !nameMap[nKey]) nameMap[nKey] = statItem;
            });

            const findStat = (line) => {
                if (!line) return null;
                const idKey = String(line.item_id !== undefined && line.item_id !== null ? line.item_id : '').trim();
                if (idKey && stats[idKey]) return stats[idKey];

                const lName = (line.item_name || line.name || '').trim().toLowerCase();
                const lModel = (line.car_model || '').trim().toLowerCase();
                if (lName && lModel && nameModelMap[`${lName}___${lModel}`]) {
                    return nameModelMap[`${lName}___${lModel}`];
                }
                if (lName && nameMap[lName]) {
                    return nameMap[lName];
                }

                let found = this.inventory.find(i => String(i.id).trim() === idKey);
                if (found) {
                    const fKey = String(found.id).trim();
                    if (stats[fKey]) return stats[fKey];
                }
                return null;
            };

            this.invoices.forEach(inv => {
                const discountRate = this.getInvoiceEffectiveDiscountRate(inv);
                (inv.items || []).forEach(line => {
                    const targetStat = findStat(line);
                    if (targetStat) {
                        const qty = Number(line.quantity) || 0;
                        const price = Number(line.price) || 0;
                        const costPrice = Number(
                            line.cost_price !== undefined && line.cost_price !== null && !isNaN(Number(line.cost_price))
                                ? line.cost_price
                                : (targetStat.item.cost_price || 0)
                        );

                        const lineRev = (qty * price) * (1 - discountRate);
                        const lineProfit = lineRev - (qty * costPrice);

                        targetStat.soldQty += qty;
                        targetStat.netSoldQty += qty;
                        targetStat.revenue += lineRev;
                        targetStat.cost += (qty * costPrice);
                        targetStat.profit += lineProfit;
                    }
                });
            });

            this.returns.forEach(ret => {
                let inv = ret.invoice_id ? this.invoices.find(i => i.id === ret.invoice_id) : null;
                let retDiscountRate = inv ? this.getInvoiceEffectiveDiscountRate(inv) : 0;

                (ret.items || []).forEach(line => {
                    const targetStat = findStat(line);
                    if (targetStat) {
                        const qty = Number(line.quantity) || 0;
                        const price = Number(line.price) || 0;
                        const costPrice = Number(
                            line.cost_price !== undefined && line.cost_price !== null && !isNaN(Number(line.cost_price))
                                ? line.cost_price
                                : (targetStat.item.cost_price || 0)
                        );

                        const lineRev = (qty * price) * (1 - retDiscountRate);
                        const lineProfit = lineRev - (qty * costPrice);

                        targetStat.returnedQty += qty;
                        targetStat.netSoldQty = Math.max(0, targetStat.netSoldQty - qty);
                        targetStat.revenue = Math.max(0, targetStat.revenue - lineRev);
                        targetStat.profit -= lineProfit;
                    }
                });
            });

            let allStats = Object.values(stats).map(s => {
                s.soldQty = Number(s.soldQty) || 0;
                s.returnedQty = Number(s.returnedQty) || 0;
                s.netSoldQty = Math.max(0, Number(s.netSoldQty) || 0);
                s.revenue = Math.round(Number(s.revenue) || 0);
                s.profit = Math.round(Number(s.profit) || 0);
                s.tiedCapital = Math.round((Number(s.item.quantity) || 0) * (Number(s.item.cost_price) || 0));
                return s;
            });

            if (modelFilter) {
                allStats = allStats.filter(s => (s.item.car_model || '').trim() === modelFilter);
            }

            const mostProfitable = [...allStats]
                .filter(s => s.profit > 0 && s.netSoldQty > 0)
                .sort((a, b) => b.profit - a.profit)
                .slice(0, 15);

            const bestSelling = [...allStats]
                .filter(s => s.netSoldQty > 0)
                .sort((a, b) => (b.netSoldQty !== a.netSoldQty ? b.netSoldQty - a.netSoldQty : b.revenue - a.revenue))
                .slice(0, 15);

            const stagnant = [...allStats]
                .filter(s => s.netSoldQty <= 0 && (Number(s.item.quantity) || 0) > 0)
                .sort((a, b) => b.tiedCapital - a.tiedCapital);

            const outOfStock = [...allStats]
                .filter(s => (Number(s.item.quantity) || 0) <= 0)
                .sort((a, b) => b.soldQty - a.soldQty);

            return {
                bestSelling,
                mostProfitable,
                stagnant,
                outOfStock,
                totalStagnantCount: stagnant.length,
                totalStagnantCapital: stagnant.reduce((sum, s) => sum + s.tiedCapital, 0),
                totalStagnantQty: stagnant.reduce((sum, s) => sum + (Number(s.item.quantity) || 0), 0)
            };
        },
        filteredStagnantItems() {
            let list = (this.itemAnalytics && this.itemAnalytics.stagnant) ? this.itemAnalytics.stagnant : [];
            if (this.stagnantSearchQuery) {
                let q = this.stagnantSearchQuery.toLowerCase().trim();
                return list.filter(s => (s.item.name && s.item.name.toLowerCase().includes(q)) || (s.item.car_model && s.item.car_model.toLowerCase().includes(q)));
            }
            if (!this.showAllStagnant) {
                return list.slice(0, 15);
            }
            return list;
        },
        lowStockItems() { 
            let list = this.inventory;
            if (this.overviewCarModelFilter) {
                list = list.filter(i => (i.car_model || '').trim() === this.overviewCarModelFilter.trim());
            }
            return list.filter(i => (Number(i.quantity) || 0) <= 2)
                       .sort((a,b) => (Number(a.quantity) || 0) - (Number(b.quantity) || 0))
                       .slice(0, 10); 
        },
        topSellingItems() {
            let salesMap = {};
            const modelFilter = (this.overviewCarModelFilter || '').trim();
            this.invoices.forEach(inv => {
                (inv.items || []).forEach(line => { 
                    const model = this.getItemCarModel(line.item_id, line);
                    if (modelFilter && model.trim() !== modelFilter) return;
                    let idKey = String(line.item_id).trim();
                    salesMap[idKey] = (salesMap[idKey] || 0) + (Number(line.quantity) || 0); 
                });
            });
            this.returns.forEach(ret => {
                (ret.items || []).forEach(line => {
                    const model = this.getItemCarModel(line.item_id, line);
                    if (modelFilter && model.trim() !== modelFilter) return;
                    let idKey = String(line.item_id).trim();
                    salesMap[idKey] = (salesMap[idKey] || 0) - (Number(line.quantity) || 0);
                });
            });
            let arr = Object.keys(salesMap).map(id => {
                let sold = Math.max(0, salesMap[id]);
                return { id: id, name: this.getItemName(id), car_model: this.getItemCarModel(id), sold_qty: sold };
            }).filter(i => i.sold_qty > 0);
            return arr.sort((a,b) => b.sold_qty - a.sold_qty).slice(0, 10);
        },
        inflationMetrics() {
            const rate = Number(this.inflationRate) || 0;
            const filterModel = this.inflationCarModelFilter;
            
            let targetItems = this.inventory;
            if (filterModel) {
                targetItems = targetItems.filter(i => i.car_model === filterModel);
            }

            let totalHistoricalCost = 0;
            let totalReplacementCost = 0;
            let totalCapitalGap = 0;
            let atRiskCount = 0;
            let severelyAtRiskCount = 0;

            let itemsAnalysis = targetItems.map(item => {
                const qty = Number(item.quantity) || 0;
                const currentCost = Number(item.cost_price) || 0;
                const currentSell = Number(item.sell_price) || 0;

                // 1. Replacement cost based on inflation rate
                const replacementCost = Math.round(currentCost * (1 + (rate / 100)));
                const costDiff = replacementCost - currentCost;
                const itemCapitalGap = Math.max(0, qty * costDiff);

                // 2. نسبة هامش الربح الحالي
                let originalMargin = 0;
                if (currentCost > 0) {
                    originalMargin = (currentSell - currentCost) / currentCost;
                }

                // 3. قاعدة التسعير الصارمة: زيادة النسبة المئوية على سعر البيع الحالي فقط لا غير (بدون أي تأثير للتكلفة)
                // مهما كانت التكلفة أعلى أو أقل من البيع، الزيادة تطبق حصرياً على سعر البيع الحالي
                // مثال: صنف يباع بـ 750 ج.م + 10% = 825 -> يُقرب تجارياً إلى 850 ج.م
                let rawRecommendedSell = rate > 0 ? (currentSell * (1 + (rate / 100))) : currentSell;

                // تطبيق التقريب التجاري الذكي (مضاعفات الـ 50 والـ 100 بدون كسور)
                let recommendedSell = rate > 0 ? this.roundCommercialPrice(rawRecommendedSell) : currentSell;

                // 4. حالة الصنف الإرشادية
                let riskStatus = 'safe';
                let riskLabel = 'سعر بيع اعتيادي';
                let riskBadgeClass = 'bg-blue-50 text-blue-800 border-blue-200';

                if (currentSell <= currentCost && currentCost > 0) {
                    riskStatus = 'severe';
                    riskLabel = 'تكلفته أعلى من بيعه';
                    riskBadgeClass = 'bg-purple-100 text-purple-800 border-purple-200';
                    severelyAtRiskCount++;
                    atRiskCount++;
                } else if (currentSell <= replacementCost && replacementCost > 0) {
                    riskStatus = 'danger';
                    riskLabel = 'هامش قريب من التكلفة';
                    riskBadgeClass = 'bg-amber-100 text-amber-800 border-amber-200';
                    atRiskCount++;
                }

                const sellDiff = Math.max(0, recommendedSell - currentSell);

                totalHistoricalCost += (qty * currentCost);
                totalReplacementCost += (qty * replacementCost);
                totalCapitalGap += itemCapitalGap;

                return {
                    id: item.id,
                    name: item.name,
                    car_model: item.car_model,
                    quantity: qty,
                    currentCost: currentCost,
                    replacementCost: replacementCost,
                    costDiff: costDiff,
                    currentSell: currentSell,
                    recommendedSell: recommendedSell,
                    sellDiff: sellDiff,
                    originalMarginPct: Math.round(originalMargin * 100),
                    riskStatus: riskStatus,
                    riskLabel: riskLabel,
                    riskBadgeClass: riskBadgeClass,
                    itemCapitalGap: itemCapitalGap,
                    rawItem: item
                };
            });

            const riskPriority = { 'severe': 1, 'danger': 2, 'warning': 3, 'safe': 4 };
            itemsAnalysis.sort((a, b) => {
                if (riskPriority[a.riskStatus] !== riskPriority[b.riskStatus]) {
                    return riskPriority[a.riskStatus] - riskPriority[b.riskStatus];
                }
                return b.itemCapitalGap - a.itemCapitalGap;
            });

            return {
                rate: rate,
                totalItemsCount: targetItems.length,
                totalHistoricalCost: Math.round(totalHistoricalCost),
                totalReplacementCost: Math.round(totalReplacementCost),
                totalCapitalGap: Math.round(totalCapitalGap),
                atRiskCount: atRiskCount,
                severelyAtRiskCount: severelyAtRiskCount,
                items: itemsAnalysis,
                atRiskItems: itemsAnalysis.filter(i => i.riskStatus === 'severe' || i.riskStatus === 'danger'),
                safeItems: itemsAnalysis.filter(i => i.riskStatus === 'safe' || i.riskStatus === 'warning')
            };
        },
        filteredInflationModalItems() {
            const list = (this.inflationMetrics && this.inflationMetrics.items) ? this.inflationMetrics.items : [];
            if (this.inflationRiskFilterOnly === 'at_risk') {
                return list.filter(i => i.riskStatus === 'severe' || i.riskStatus === 'danger');
            }
            if (this.inflationRiskFilterOnly === 'safe') {
                return list.filter(i => i.riskStatus === 'safe' || i.riskStatus === 'warning');
            }
            return list;
        },
        filteredPaymentsList() {
            let list = this.payments.map(p => {
                return {
                    ...p,
                    customer_name: this.getCustomerName(p.customer_id)
                };
            });
            if (this.paymentsFilterMethod) {
                list = list.filter(p => (p.method || 'كاش') === this.paymentsFilterMethod);
            }
            if (this.paymentsSearchQuery) {
                let q = this.paymentsSearchQuery.toLowerCase();
                list = list.filter(p => 
                    (p.customer_name && p.customer_name.toLowerCase().includes(q)) ||
                    (p.description && p.description.toLowerCase().includes(q)) ||
                    (p.method && p.method.toLowerCase().includes(q)) ||
                    (p.amount && p.amount.toString().includes(q)) ||
                    (p.gross_amount && p.gross_amount.toString().includes(q))
                );
            }
            return list.sort((a, b) => new Date(b.date) - new Date(a.date));
        },
        itemSalesStats() {
            if (!this.activeItemForHistory) {
                return {
                    totalStock: 0,
                    totalSold: 0,
                    totalReturned: 0,
                    netSold: 0,
                    remaining: 0,
                    totalRevenue: 0,
                    customersList: [],
                    invoiceLines: [],
                    returnLines: []
                };
            }
            const itemId = String(this.activeItemForHistory.id).trim();
            let invoiceLines = [];
            let customerAgg = {};

            this.invoices.forEach(inv => {
                const discountRate = this.getInvoiceEffectiveDiscountRate(inv);
                (inv.items || []).forEach(line => {
                    if (String(line.item_id).trim() === itemId) {
                        let qty = Number(line.quantity) || 0;
                        let price = Number(line.price) || 0;
                        let lineTotal = (qty * price) * (1 - discountRate);
                        let custName = this.getCustomerName(inv.customer_id);

                        invoiceLines.push({
                            invoice_id: inv.id,
                            date: inv.date,
                            customer_id: inv.customer_id,
                            customer_name: custName,
                            quantity: qty,
                            price: price,
                            total: Math.round(lineTotal),
                            discount: inv.discount || 0
                        });

                        if (!customerAgg[inv.customer_id]) {
                            customerAgg[inv.customer_id] = {
                                customer_id: inv.customer_id,
                                customer_name: custName,
                                quantity: 0,
                                totalAmount: 0,
                                invoicesCount: 0
                            };
                        }
                        customerAgg[inv.customer_id].quantity += qty;
                        customerAgg[inv.customer_id].totalAmount += lineTotal;
                        customerAgg[inv.customer_id].invoicesCount += 1;
                    }
                });
            });

            let returnLines = [];
            this.returns.forEach(ret => {
                let inv = ret.invoice_id ? this.invoices.find(i => i.id === ret.invoice_id) : null;
                let retDiscountRate = inv ? this.getInvoiceEffectiveDiscountRate(inv) : 0;
                (ret.items || []).forEach(line => {
                    if (String(line.item_id).trim() === itemId) {
                        let qty = Number(line.quantity) || 0;
                        let price = Number(line.price) || 0;
                        let lineTotal = (qty * price) * (1 - retDiscountRate);
                        let custName = this.getCustomerName(ret.customer_id);

                        returnLines.push({
                            return_id: ret.id,
                            date: ret.date,
                            customer_id: ret.customer_id,
                            customer_name: custName,
                            quantity: qty,
                            price: price,
                            total: Math.round(lineTotal)
                        });

                        if (customerAgg[ret.customer_id]) {
                            customerAgg[ret.customer_id].quantity -= qty;
                            customerAgg[ret.customer_id].totalAmount -= lineTotal;
                        }
                    }
                });
            });

            let totalSold = invoiceLines.reduce((sum, l) => sum + l.quantity, 0);
            let totalReturned = returnLines.reduce((sum, l) => sum + l.quantity, 0);
            let netSold = totalSold - totalReturned;
            let totalRevenue = invoiceLines.reduce((sum, l) => sum + l.total, 0);

            let customersList = Object.values(customerAgg)
                .filter(c => c.quantity > 0)
                .map(c => {
                    return {
                        ...c,
                        percentage: totalSold > 0 ? ((c.quantity / totalSold) * 100).toFixed(1) : 0
                    };
                })
                .sort((a, b) => b.quantity - a.quantity);

            let currentItemInInv = this.getItem(itemId) || this.activeItemForHistory;
            let remaining = Number(currentItemInInv.quantity) || 0;
            let totalStock = currentItemInInv.initial_quantity !== undefined ? 
                             Number(currentItemInInv.initial_quantity) : (remaining + netSold);

            invoiceLines.sort((a, b) => new Date(b.date) - new Date(a.date));
            returnLines.sort((a, b) => new Date(b.date) - new Date(a.date));

            return {
                totalStock,
                totalSold,
                totalReturned,
                netSold,
                remaining,
                totalRevenue,
                customersList,
                invoiceLines,
                returnLines
            };
        },
        activeInvoiceReturnSummary() {
            return this.getInvoiceReturnSummary(this.activeInvoice);
        },
        customerInvoicesForReturn() {
            if (!this.newReturn.customer_id) return [];
            return this.invoices.filter(i => i.customer_id === this.newReturn.customer_id);
        },
        selectedInvoiceForReturn() {
            if (!this.newReturn.invoice_id) return null;
            return this.invoices.find(i => i.id === this.newReturn.invoice_id) || null;
        },
        filteredExpenses() {
            let list = this.expenses;
            if (this.expenseCategoryFilter) {
                list = list.filter(e => e.category === this.expenseCategoryFilter);
            }
            if (this.expenseMonthFilter) {
                list = list.filter(e => e.date && e.date.startsWith(this.expenseMonthFilter));
            }
            if (this.expenseSearchQuery) {
                let q = this.expenseSearchQuery.toLowerCase();
                list = list.filter(e => 
                    (e.category && e.category.toLowerCase().includes(q)) ||
                    (e.notes && e.notes.toLowerCase().includes(q)) ||
                    (e.payment_method && e.payment_method.toLowerCase().includes(q)) ||
                    (e.amount && e.amount.toString().includes(q))
                );
            }
            return list.sort((a, b) => new Date(b.date) - new Date(a.date));
        },
        allExpensesSum() {
            return this.expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        },
        filteredExpensesSum() {
            return this.filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
        },
        expensesByCategory() {
            let map = {};
            this.expenses.forEach(e => {
                let cat = e.category || 'أخرى';
                map[cat] = (map[cat] || 0) + (Number(e.amount) || 0);
            });
            return Object.keys(map).map(cat => ({ category: cat, total: map[cat] })).sort((a, b) => b.total - a.total);
        },
        effectiveInitialCapital() {
            if (this.financialSettings.initialCapital !== null && this.financialSettings.initialCapital !== undefined && this.financialSettings.initialCapital !== '' && !isNaN(Number(this.financialSettings.initialCapital)) && Number(this.financialSettings.initialCapital) > 0) {
                return Number(this.financialSettings.initialCapital);
            }
            // Auto calculate initial capital based on starting container / inventory cost + starting cash
            let startingInventoryCost = (this.dashboardMetrics.remainingCost + this.dashboardMetrics.soldCost);
            return Math.round(startingInventoryCost + (Number(this.financialSettings.initialCash) || 0));
        },
        financialStatements() {
            const yearFilter = this.financialStatementYearFilter;

            let targetInvoices = this.invoices;
            let targetReturns = this.returns;
            let targetExpenses = this.expenses;

            if (yearFilter) {
                targetInvoices = targetInvoices.filter(i => i.date && i.date.startsWith(yearFilter));
                targetReturns = targetReturns.filter(r => r.date && r.date.startsWith(yearFilter));
                targetExpenses = targetExpenses.filter(e => e.date && e.date.startsWith(yearFilter));
            }

            // 1. Revenue & COGS
            let revenue = 0;
            let cogs = 0;

            targetInvoices.forEach(inv => {
                const discountRate = this.getInvoiceEffectiveDiscountRate(inv);
                (inv.items || []).forEach(line => {
                    const qty = Number(line.quantity) || 0;
                    const price = Number(line.price) || 0;
                    let itemObj = this.getItem(line.item_id);
                    const cost = (line.cost_price !== undefined && line.cost_price !== null && !isNaN(Number(line.cost_price)))
                        ? Number(line.cost_price)
                        : (itemObj ? (Number(itemObj.cost_price) || 0) : 0);

                    let lineRev = (qty * price) * (1 - discountRate);

                    revenue += lineRev;
                    cogs += (qty * cost);
                });
            });

            targetReturns.forEach(ret => {
                let inv = ret.invoice_id ? this.invoices.find(i => i.id === ret.invoice_id) : null;
                let retDiscountRate = inv ? this.getInvoiceEffectiveDiscountRate(inv) : 0;
                (ret.items || []).forEach(line => {
                    const qty = Number(line.quantity) || 0;
                    const price = Number(line.price) || 0;
                    let itemObj = this.getItem(line.item_id);
                    const cost = (line.cost_price !== undefined && line.cost_price !== null && !isNaN(Number(line.cost_price)))
                        ? Number(line.cost_price)
                        : (itemObj ? (Number(itemObj.cost_price) || 0) : 0);

                    let lineRev = (qty * price) * (1 - retDiscountRate);

                    revenue -= lineRev;
                    cogs -= (qty * cost);
                });
            });

            revenue = Math.max(0, Math.round(revenue));
            cogs = Math.max(0, Math.round(cogs));
            const grossProfit = revenue - cogs;
            const grossProfitMargin = revenue > 0 ? ((grossProfit / revenue) * 100).toFixed(1) : 0;

            // 2. Operating Expenses
            const totalOpExpenses = Math.round(targetExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0));
            const depreciation = Math.round(Number(this.financialSettings.annualDepreciation) || 0);
            const operatingProfit = grossProfit - totalOpExpenses - depreciation; // EBIT
            const interestExpense = 0;
            const earningsBeforeTax = operatingProfit - interestExpense;
            const tax = Math.round(Number(this.financialSettings.unpaidTaxes) || 0);
            const netIncome = earningsBeforeTax - tax;
            const netProfitMargin = revenue > 0 ? ((netIncome / revenue) * 100).toFixed(1) : 0;

            const dividends = Math.round(Number(this.financialSettings.ownerDrawings) || 0);
            const retainedEarningsPeriod = netIncome - dividends;

            // 3. Balance Sheet components
            const initialCash = Math.round(Number(this.financialSettings.initialCash) || 0);
            const allTimeExpenses = Math.round(this.allExpensesSum);
            const currentCash = Math.round(initialCash + this.totalPaymentsReceived - allTimeExpenses - dividends);

            const receivables = Math.round(this.totalCustomerDebts);
            const inventoryVal = Math.round(this.dashboardMetrics.remainingCost);
            const totalCurrentAssets = currentCash + receivables + inventoryVal;

            const grossPPE = Math.round(Number(this.financialSettings.fixedAssets) || 0);
            const netPPE = Math.max(0, grossPPE - depreciation);
            const totalAssets = totalCurrentAssets + netPPE;

            const payables = Math.round(Number(this.financialSettings.payables) || 0);
            const shortTermLoans = Math.round(Number(this.financialSettings.shortTermLoans) || 0);
            const unpaidTaxes = Math.round(Number(this.financialSettings.unpaidTaxes) || 0);
            const totalCurrentLiabilities = payables + shortTermLoans + unpaidTaxes;

            const longTermLoans = Math.round(Number(this.financialSettings.longTermLoans) || 0);
            const totalLiabilities = totalCurrentLiabilities + longTermLoans;

            const commonStock = this.effectiveInitialCapital;
            // Balance sheet equation: Total Assets = Total Liabilities + Total Equity
            // Total Equity = Common Stock + Retained Earnings
            // Retained Earnings = Total Assets - Total Liabilities - Common Stock
            const cumulativeRetainedEarnings = totalAssets - totalLiabilities - commonStock;
            const totalEquity = commonStock + cumulativeRetainedEarnings;
            const totalLiabilitiesAndEquity = totalLiabilities + totalEquity;

            const isBalanced = Math.abs(totalAssets - totalLiabilitiesAndEquity) < 1;

            // 4. Cash Flow Statement
            const operatingCashFlow = netIncome + depreciation - receivables - inventoryVal + payables;
            const investingCashFlow = -grossPPE;
            const financingCashFlow = -shortTermLoans - longTermLoans - dividends;
            const netCashChange = currentCash - initialCash;

            return {
                revenue,
                cogs,
                grossProfit,
                grossProfitMargin,
                totalOpExpenses,
                depreciation,
                operatingProfit,
                interestExpense,
                earningsBeforeTax,
                tax,
                netIncome,
                netProfitMargin,
                dividends,
                retainedEarningsPeriod,

                cash: currentCash,
                receivables,
                inventory: inventoryVal,
                totalCurrentAssets,
                grossPPE,
                netPPE,
                totalAssets,

                payables,
                shortTermLoans,
                unpaidTaxes,
                totalCurrentLiabilities,
                longTermLoans,
                totalLiabilities,

                commonStock,
                cumulativeRetainedEarnings,
                totalEquity,
                totalLiabilitiesAndEquity,
                isBalanced,

                operatingCashFlow,
                investingCashFlow,
                financingCashFlow,
                netCashChange,
                cashAtStart: initialCash,
                cashAtEnd: currentCash
            };
        },
        activeOrSubTabLabel() {
            switch (this.activeOrSubTab) {
                case 'executive_brief': return 'مذكرة الشركاء التنفيذية';
                case 'purchase_plan': return 'أمر الشراء';
                case 'balance_plan': return 'خطة التوازن';
                case 'reorder_radar': return 'رادار الطلب';
                case 'pareto_abc': return 'تصنيف باريتو';
                case 'cash_bridge': return 'جسر السيولة';
                default: return 'التقرير';
            }
        },
        orAnalysis() {
            const settings = this.orSettings || {};
            const leadTime = Number(settings.leadTimeDays) || 70;
            const safetyDays = Number(settings.safetyBufferDays) || 15;
            const targetDays = Number(settings.targetCoverageDays) || (leadTime + 30);
            const availableCash = Math.max(0, Number(settings.availableCash) || 0);

            // إعدادات الدفعة المقدمة (نسبة % أو مبلغ ثابت Amount)
            const downPaymentType = settings.downPaymentType || 'percent'; // 'percent' or 'amount'
            const downPaymentPctSetting = Math.max(0, Math.min(100, Number(settings.downPaymentPct) || 50));
            const downPaymentAmountSetting = Math.max(0, Number(settings.downPaymentAmount) || 0);

            // إعدادات مساحة الشحن والجمارك والمصاريف عموماً (نقل، تخليص، إلخ)
            const logisticsCostType = settings.logisticsCostType || 'percent'; // 'percent' or 'amount'
            const logisticsCostPctSetting = Math.max(0, Number(settings.logisticsCostPct) || 20);
            const logisticsCostAmountSetting = Math.max(0, Number(settings.logisticsCostAmount) || 0);

            // 1. Calculate historical sales period
            let minDate = null;
            let maxDate = null;
            (this.invoices || []).forEach(inv => {
                if (inv && inv.date) {
                    let d = new Date(inv.date).getTime();
                    if (!isNaN(d)) {
                        if (!minDate || d < minDate) minDate = d;
                        if (!maxDate || d > maxDate) maxDate = d;
                    }
                }
            });
            let now = Date.now();
            if (!minDate) minDate = now - (60 * 86400000);
            if (!maxDate || maxDate < minDate) maxDate = now;
            let historyDays = Math.max(30, Math.round((maxDate - minDate) / 86400000) || 30);

            // 2. Aggregate sales & returns per item
            let salesMap = {};
            (this.invoices || []).forEach(inv => {
                (inv.items || []).forEach(line => {
                    let id = String(line.item_id || line.id || '').trim();
                    if (!id) return;
                    if (!salesMap[id]) {
                        salesMap[id] = { soldQty: 0, returnedQty: 0, totalRevenue: 0, totalCost: 0, invoiceCount: 0 };
                    }
                    let q = Number(line.quantity) || 0;
                    let p = Number(line.price) || 0;
                    let c = Number(line.cost_price !== undefined ? line.cost_price : (this.getItem(id)?.cost_price || 0));
                    salesMap[id].soldQty += q;
                    salesMap[id].totalRevenue += (q * p);
                    salesMap[id].totalCost += (q * c);
                    salesMap[id].invoiceCount += 1;
                });
            });

            (this.returns || []).forEach(ret => {
                (ret.items || []).forEach(line => {
                    let id = String(line.item_id || line.id || '').trim();
                    if (!id || !salesMap[id]) return;
                    let q = Number(line.quantity) || 0;
                    let p = Number(line.price) || 0;
                    salesMap[id].returnedQty += q;
                    salesMap[id].totalRevenue -= (q * p);
                });
            });

            // 3. Process each item in inventory
            let totalRevenueSum = 0;
            let processedItems = (this.inventory || []).map(item => {
                let id = String(item.id).trim();
                let stat = salesMap[id] || { soldQty: 0, returnedQty: 0, totalRevenue: 0, totalCost: 0, invoiceCount: 0 };
                let netSold = Math.max(0, stat.soldQty - stat.returnedQty);
                let currentQty = Number(item.quantity) || 0;
                let costPrice = Number(item.cost_price) || 0;
                let sellPrice = Number(item.sell_price) || 0;
                let profitPerUnit = sellPrice - costPrice;
                let profitMarginPct = sellPrice > 0 ? ((profitPerUnit / sellPrice) * 100) : 0;
                let revenue = Math.max(0, stat.totalRevenue);
                totalRevenueSum += revenue;

                // Demand rates
                let dailyBurnRate = netSold / historyDays;
                let weeklyBurnRate = dailyBurnRate * 7;
                let monthlyBurnRate = dailyBurnRate * 30;

                // Operations Research formulas calibrated for wholesale distributor:
                // Lead Time Demand: demand during the 70-day lead time
                let leadTimeDemand = Math.ceil(dailyBurnRate * leadTime);
                // Safety Stock: buffer for shipment delays (15 days)
                let safetyStock = Math.ceil(dailyBurnRate * safetyDays);
                // Reorder Point (ROP): when current stock hits ROP, order now!
                let reorderPoint = leadTimeDemand + safetyStock;
                // Target stock: stock needed to cover lead time + 30 days buffer
                let targetStock = Math.ceil(dailyBurnRate * targetDays) + safetyStock;

                // Days of stock remaining
                let daysOfStockLeft = dailyBurnRate > 0 ? Math.round(currentQty / dailyBurnRate) : (currentQty > 0 ? 999 : 0);

                // Health Status Classification
                let status = 'safe';
                let statusLabel = 'آمن ومغطى';
                let statusColor = 'text-green-700 bg-green-100 border-green-300';

                if (netSold === 0 && currentQty > 0) {
                    status = 'dead';
                    statusLabel = 'صنف راكد (مبيعات صفر)';
                    statusColor = 'text-gray-600 bg-gray-100 border-gray-300';
                } else if (currentQty <= 0 && netSold > 0) {
                    status = 'stockout';
                    statusLabel = 'منفد تماماً (فرصة ضائعة)';
                    statusColor = 'text-red-700 bg-red-100 border-red-300 animate-pulse';
                } else if (currentQty < leadTimeDemand && netSold > 0) {
                    status = 'critical';
                    statusLabel = 'خطر نفاذ قبل وصول الشحنة';
                    statusColor = 'text-red-600 bg-red-50 border-red-300';
                } else if (currentQty < reorderPoint && netSold > 0) {
                    status = 'warning';
                    statusLabel = 'وصل لنقطة إعادة الطلب';
                    statusColor = 'text-amber-700 bg-amber-100 border-amber-300';
                }

                // Recommended Order Quantity (Theoretical)
                let recommendedQty = 0;
                if (netSold > 0) {
                    recommendedQty = Math.max(0, targetStock - currentQty);
                }

                return {
                    id: item.id,
                    name: item.name,
                    car_model: item.car_model || '---',
                    currentQty,
                    costPrice,
                    sellPrice,
                    profitPerUnit,
                    profitMarginPct,
                    netSold,
                    revenue,
                    dailyBurnRate,
                    weeklyBurnRate,
                    monthlyBurnRate,
                    leadTimeDemand,
                    safetyStock,
                    reorderPoint,
                    targetStock,
                    daysOfStockLeft,
                    status,
                    statusLabel,
                    statusColor,
                    recommendedQty,
                    tiedCapital: currentQty * costPrice
                };
            });

            // 4. Pareto ABC Classification (80/20 Rule)
            let sortedByRevenue = [...processedItems].sort((a, b) => b.revenue - a.revenue);
            let runningRevenue = 0;
            sortedByRevenue.forEach(item => {
                if (item.revenue <= 0) {
                    item.abcClass = 'D'; // Dead / Zero revenue
                    item.abcLabel = 'راكد (D)';
                    item.abcBadge = 'bg-gray-200 text-gray-700 border-gray-300';
                } else {
                    runningRevenue += item.revenue;
                    let share = totalRevenueSum > 0 ? (runningRevenue / totalRevenueSum) * 100 : 100;
                    if (share <= 80) {
                        item.abcClass = 'A';
                        item.abcLabel = 'فئة A (الأعلى مبيعاً)';
                        item.abcBadge = 'bg-emerald-100 text-emerald-800 border-emerald-300';
                    } else if (share <= 95) {
                        item.abcClass = 'B';
                        item.abcLabel = 'فئة B (متوسط الحركة)';
                        item.abcBadge = 'bg-blue-100 text-blue-800 border-blue-300';
                    } else {
                        item.abcClass = 'C';
                        item.abcLabel = 'فئة C (حركة خفيفة)';
                        item.abcBadge = 'bg-amber-100 text-amber-800 border-amber-300';
                    }
                }
            });

            // 5. Smart Budget Allocation & Knapsack Optimization
            // Compute Priority Scores for items that need ordering
            let orderCandidates = processedItems.filter(i => i.recommendedQty > 0 || (settings.customOrderOverrides && settings.customOrderOverrides[i.id] !== undefined));
            
            orderCandidates.forEach(i => {
                let urgencyWeight = (i.status === 'stockout') ? 100 : (i.status === 'critical') ? 80 : (i.status === 'warning') ? 50 : 20;
                let abcWeight = (i.abcClass === 'A') ? 3 : (i.abcClass === 'B') ? 2 : 1;
                // Balanced strategy: give high weight to high turnover items with fair margins
                i.priorityScore = urgencyWeight * abcWeight * (1 + (i.profitMarginPct / 100));

                // Phased Sourcing tagging: Phase 1 is for urgent critical/stockout items in Class A or B
                i.phase = ((i.status === 'stockout' || i.status === 'critical') && (i.abcClass === 'A' || i.abcClass === 'B')) ? 'phase1' : 'phase2';
                i.phaseLabel = (i.phase === 'phase1') ? 'شريحة 1 (ضرورة قصوى)' : 'شريحة 2 (توسع واستكمال)';

                // Final order quantity: user override if present, else recommendedQty
                let override = settings.customOrderOverrides ? settings.customOrderOverrides[i.id] : undefined;
                i.orderQty = (override !== undefined) ? Math.max(0, Number(override) || 0) : i.recommendedQty;

                // China Purchase Price (سعر الشراء من مصنع الصين قبل الشحن والجمارك)
                let chinaOverride = settings.customChinaPriceOverrides ? settings.customChinaPriceOverrides[i.id] : undefined;
                i.chinaCostPrice = (chinaOverride !== undefined && chinaOverride !== null && chinaOverride !== '') 
                    ? Math.max(0, Number(chinaOverride)) 
                    : i.costPrice;
                i.orderTotalChinaCost = i.orderQty * i.chinaCostPrice;
            });

            // Sort order candidates by priority score
            orderCandidates.sort((a, b) => b.priorityScore - a.priorityScore);

            // Totals of China Purchase (إجمالي تكلفة الشراء من مصنع الصين):
            let totalChinaOrderCost = orderCandidates.reduce((s, i) => s + i.orderTotalChinaCost, 0);
            let totalOrderUnits = orderCandidates.reduce((s, i) => s + i.orderQty, 0);

            // مساحة الشحن والجمارك والمصاريف عموماً (نقل، تخليص، إلخ):
            let totalLogisticsCost = 0;
            if (logisticsCostType === 'percent') {
                totalLogisticsCost = totalChinaOrderCost * (logisticsCostPctSetting / 100);
            } else {
                totalLogisticsCost = logisticsCostAmountSetting;
            }
            let effectiveLogisticsPct = totalChinaOrderCost > 0 ? ((totalLogisticsCost / totalChinaOrderCost) * 100) : logisticsCostPctSetting;

            // التكلفة الكلية للشحنة واصلة المخزن (سعر الصين + مصاريف الشحن والجمارك والنقل):
            let totalLandedOrderCost = totalChinaOrderCost + totalLogisticsCost;

            // حساب التكلفة واصلة المخزن وهامش الربح الحقيقي لكل قطعة بعد احتساب الشحن والجمارك:
            orderCandidates.forEach(i => {
                i.unitLogisticsCost = i.chinaCostPrice * (effectiveLogisticsPct / 100);
                i.unitLandedCost = i.chinaCostPrice + i.unitLogisticsCost;
                i.orderTotalLandedCost = i.orderQty * i.unitLandedCost;
                i.unitRealProfit = i.sellPrice - i.unitLandedCost;
                i.orderExpectedProfit = i.orderQty * i.unitRealProfit;
            });

            let totalOrderExpectedProfit = orderCandidates.reduce((s, i) => s + i.orderExpectedProfit, 0);

            // احتساب الدفعة المقدمة لمورد الصين (مرونة: نسبة % أو مبلغ ثابت Amount):
            let orderDownPayment = 0;
            let effectiveDownPct = 0;
            if (downPaymentType === 'percent') {
                effectiveDownPct = downPaymentPctSetting;
                orderDownPayment = totalChinaOrderCost * (effectiveDownPct / 100);
            } else {
                orderDownPayment = Math.min(totalChinaOrderCost, downPaymentAmountSetting);
                effectiveDownPct = totalChinaOrderCost > 0 ? ((orderDownPayment / totalChinaOrderCost) * 100) : 0;
            }

            // المستحقات عند وصول الشحنة بعد 70 يوماً (اليوم 70 بالميناء):
            // 1. مؤخر مصنع الصين:
            let orderRemainingChinaSupplier = Math.max(0, totalChinaOrderCost - orderDownPayment);
            // 2. مصاريف الشحن والجمارك والنقل والتخليص عند استلام الحاوية:
            let shippingCustomsDueOnArrival = totalLogisticsCost;
            // 3. إجمالي المطلوب سداده عند الاستلام:
            let totalDueOnArrival = orderRemainingChinaSupplier + shippingCustomsDueOnArrival;

            // مؤشرات التوافق للواجهة:
            let totalOrderCost = totalLandedOrderCost;
            let totalOrderDownPayment = orderDownPayment;
            let totalOrderRemaining = totalDueOnArrival;

            // أمان وجاهزية كاش المقدم الحاضر:
            let immediateDownCoverageRatio = totalOrderDownPayment > 0 ? Math.round((availableCash / totalOrderDownPayment) * 100) : 100;
            let immediateDownGap = Math.max(0, totalOrderDownPayment - availableCash);

            // القوة الشرائية المتاحة:
            let purchasingPower = effectiveDownPct > 0 ? (availableCash / (effectiveDownPct / 100)) : (availableCash * 2);

            // ميزانية طلبية الصين المستهدفة وتدقيق التوافق:
            let targetChinaBudget = Math.max(0, Number(settings.targetChinaBudget) || 3000000);
            let budgetMode = settings.budgetMode || 'china_only';
            let budgetDiff = totalChinaOrderCost - targetChinaBudget;
            let budgetRatio = targetChinaBudget > 0 ? ((totalChinaOrderCost / targetChinaBudget) * 100) : 0;
            let isBudgetOverrun = targetChinaBudget > 0 && totalChinaOrderCost > (targetChinaBudget + 5000);
            let isBudgetMatched = targetChinaBudget > 0 && Math.abs(totalChinaOrderCost - targetChinaBudget) <= (targetChinaBudget * 0.05);

            // 6. Cash Bridge & Receivables Analysis (4 Installments over 30 Days)
            // Customer debts currently owed:
            let totalReceivables = (this.customers || []).reduce((sum, c) => sum + (Number(c.balance) > 0 ? Number(c.balance) : 0), 0);
            
            // Expected 4 weekly installment collections from existing debts:
            let weeklyInstallmentDebt = totalReceivables / 4;
            let week1Inflow = weeklyInstallmentDebt;
            let week2Inflow = weeklyInstallmentDebt;
            let week3Inflow = weeklyInstallmentDebt;
            let week4Inflow = weeklyInstallmentDebt; // By day 30, all existing debts collected

            // Expected weekly sales rate (based on history)
            let avgDailySalesRevenue = totalRevenueSum / historyDays;
            let avgWeeklySalesRevenue = avgDailySalesRevenue * 7;
            // Since customers buy on credit with 4 weekly installments,
            // sales made in weeks 1-6 will also be largely collected by day 70:
            let projectedFutureSalesCollectedBeforeArrival = avgDailySalesRevenue * Math.max(0, leadTime - 15);
            let totalProjectedInflowsBeforeArrival = totalReceivables + Math.max(0, projectedFutureSalesCollectedBeforeArrival);

            // Cash Bridge Coverage Ratio:
            // هل تغطي التحصيلات المتوقعة إجمالي المطلوب عند الاستلام (مؤخر الصين + الجمارك والشحن)؟
            let cashBridgeCoverageRatio = totalDueOnArrival > 0 
                ? (totalProjectedInflowsBeforeArrival / totalDueOnArrival) * 100 
                : 100;

            // Summary metrics
            let stockoutCount = processedItems.filter(i => i.status === 'stockout').length;
            let criticalCount = processedItems.filter(i => i.status === 'critical').length;
            let warningCount = processedItems.filter(i => i.status === 'warning').length;
            let safeCount = processedItems.filter(i => i.status === 'safe').length;
            let deadCount = processedItems.filter(i => i.status === 'dead').length;
            let totalTiedCapitalInDeadStock = processedItems.filter(i => i.status === 'dead').reduce((s, i) => s + i.tiedCapital, 0);

            // 7. Ultra-Balance & Capital Mobilization Plan (خطة التوازن المالي وتوليد السيولة لتمويل البضاعة)
            let collectionWeeks = Math.max(1, Math.min(4, Number(settings.collectionTargetWeeks) || 2));
            let targetCollectionFromDebts = weeklyInstallmentDebt * collectionWeeks;

            let deadStockLiquidationTargetPct = Math.max(0, Math.min(100, Number(settings.liquidationTargetPct) || 30));
            let deadStockLiquidationCash = (totalTiedCapitalInDeadStock * (deadStockLiquidationTargetPct / 100));

            // Retained operating cash flow during collection window:
            let weeklyOperatingMargin = Math.max(0, avgWeeklySalesRevenue * 0.18);
            let retainedOperatingCash = weeklyOperatingMargin * collectionWeeks * 0.5;

            // Total Mobilized Internal Cash for Down Payment (A + B + C + D):
            let totalMobilizedDownPaymentCash = availableCash + targetCollectionFromDebts + deadStockLiquidationCash + retainedOperatingCash;

            // Down Payment needed:
            let downPaymentNeeded = orderDownPayment;
            let downPaymentGap = downPaymentNeeded - totalMobilizedDownPaymentCash;
            let downPaymentCoverageRatio = downPaymentNeeded > 0 
                ? (totalMobilizedDownPaymentCash / downPaymentNeeded) * 100 
                : 100;

            // Phased Sourcing Strategy:
            let phase1Candidates = orderCandidates.filter(i => i.phase === 'phase1' && i.orderQty > 0);
            let phase1Units = phase1Candidates.reduce((s, i) => s + i.orderQty, 0);
            let phase1ChinaCost = phase1Candidates.reduce((s, i) => s + i.orderTotalChinaCost, 0);
            let phase1Logistics = phase1ChinaCost * (effectiveLogisticsPct / 100);
            let phase1Cost = phase1ChinaCost + phase1Logistics;
            let phase1Down = (downPaymentType === 'percent') 
                ? (phase1ChinaCost * (effectiveDownPct / 100)) 
                : Math.min(phase1ChinaCost, orderDownPayment);
            let phase1CoverageRatio = phase1Down > 0 ? (totalMobilizedDownPaymentCash / phase1Down) * 100 : 100;

            let phase2Candidates = orderCandidates.filter(i => i.phase === 'phase2' && i.orderQty > 0);
            let phase2Units = phase2Candidates.reduce((s, i) => s + i.orderQty, 0);
            let phase2ChinaCost = phase2Candidates.reduce((s, i) => s + i.orderTotalChinaCost, 0);
            let phase2Logistics = phase2ChinaCost * (effectiveLogisticsPct / 100);
            let phase2Cost = phase2ChinaCost + phase2Logistics;
            let phase2Down = Math.max(0, orderDownPayment - phase1Down);

            // Top Debtors with weekly installment and targeted collection:
            let topDebtors = [...(this.customers || [])]
                .filter(c => Number(c.balance) > 0)
                .sort((a, b) => Number(b.balance) - Number(a.balance))
                .slice(0, 6)
                .map(c => {
                    let bal = Number(c.balance) || 0;
                    let weekly = bal / 4;
                    let targetCol = weekly * collectionWeeks;
                    return {
                        id: c.id,
                        name: c.name,
                        balance: bal,
                        weeklyInstallment: weekly,
                        targetCollection: targetCol
                    };
                });

            // Top Dead Stock Items tying up capital:
            let deadStockList = processedItems
                .filter(i => i.status === 'dead' && i.currentQty > 0)
                .sort((a, b) => b.tiedCapital - a.tiedCapital)
                .slice(0, 10);

            return {
                historyDays,
                leadTime,
                safetyDays,
                downPct: effectiveDownPct,
                downPaymentType,
                downPaymentAmount: downPaymentAmountSetting,
                logisticsCostType,
                logisticsCostPct: logisticsCostPctSetting,
                logisticsCostAmount: logisticsCostAmountSetting,
                effectiveLogisticsPct,
                availableCash,
                purchasingPower,
                items: processedItems,
                purchaseOrder: orderCandidates.filter(i => i.orderQty > 0),
                allOrderCandidates: orderCandidates,
                totalOrderUnits,
                totalChinaOrderCost,
                totalLogisticsCost,
                totalLandedOrderCost,
                totalOrderCost,
                totalOrderDownPayment,
                immediateDownCoverageRatio,
                immediateDownGap,
                orderRemainingChinaSupplier,
                shippingCustomsDueOnArrival,
                totalDueOnArrival,
                totalOrderRemaining,
                totalOrderExpectedProfit,
                targetChinaBudget,
                budgetMode,
                budgetDiff,
                budgetRatio,
                isBudgetOverrun,
                isBudgetMatched,
                budgetUtilizationPct: purchasingPower > 0 ? ((totalChinaOrderCost / purchasingPower) * 100) : 0,
                cashRemainingAfterDownPayment: availableCash - totalOrderDownPayment,
                
                // Cash bridge
                totalReceivables,
                weeklyInstallmentDebt,
                week1Inflow,
                week2Inflow,
                week3Inflow,
                week4Inflow,
                avgDailySalesRevenue,
                avgWeeklySalesRevenue,
                totalProjectedInflowsBeforeArrival,
                cashBridgeCoverageRatio,

                // Counts
                stockoutCount,
                criticalCount,
                warningCount,
                safeCount,
                deadCount,
                totalTiedCapitalInDeadStock,

                // Ultra-Balance Plan
                collectionWeeks,
                targetCollectionFromDebts,
                deadStockLiquidationTargetPct,
                deadStockLiquidationCash,
                retainedOperatingCash,
                totalMobilizedDownPaymentCash,
                downPaymentNeeded,
                downPaymentGap,
                downPaymentCoverageRatio,
                phase1Candidates,
                phase1Units,
                phase1ChinaCost,
                phase1Logistics,
                phase1Cost,
                phase1Down,
                phase1CoverageRatio,
                phase2Candidates,
                phase2Units,
                phase2ChinaCost,
                phase2Logistics,
                phase2Cost,
                phase2Down,
                topDebtors,
                deadStockList
            };
        },
        filteredOrRadarItems() {
            let list = this.orAnalysis ? (this.orAnalysis.items || []) : [];
            let st = this.orSettings.statusFilter;
            let car = this.orSettings.carModelFilter;
            let q = (this.orSettings.searchQuery || '').trim().toLowerCase();

            return list.filter(item => {
                if (st !== 'all' && item.status !== st) return false;
                if (car && item.car_model !== car) return false;
                if (q) {
                    let matchName = item.name && item.name.toLowerCase().includes(q);
                    let matchCar = item.car_model && item.car_model.toLowerCase().includes(q);
                    if (!matchName && !matchCar) return false;
                }
                return true;
            });
        },
        filteredOrPurchaseOrder() {
            let list = this.orAnalysis ? (this.orAnalysis.allOrderCandidates || []) : [];
            let car = this.orSettings.carModelFilter;
            let phase = this.orSettings.selectedPhaseFilter;
            let q = (this.orSettings.searchQuery || '').trim().toLowerCase();

            return list.filter(item => {
                if (phase && phase !== 'all' && item.phase !== phase) return false;
                if (car && item.car_model !== car) return false;
                if (q) {
                    let matchName = item.name && item.name.toLowerCase().includes(q);
                    let matchCar = item.car_model && item.car_model.toLowerCase().includes(q);
                    if (!matchName && !matchCar) return false;
                }
                return true;
            });
        },
        topExecutiveItems() {
            let list = this.orAnalysis ? (this.orAnalysis.purchaseOrder || []) : [];
            return list.slice(0, 15);
        }
    },
    methods: {
        viewCustomerStatement(cust) {
            this.activeCustomerStatement = cust;
            let txs = [];
            this.invoices.filter(i => i.customer_id === cust.id).forEach(inv => {
                txs.push({ date: inv.date, type: "فاتورة مبيعات", ref: "#" + inv.id, debit: inv.total, credit: 0, amount: inv.total, is_cash: false, details: "فاتورة مبيعات" });
            });
            this.returns.filter(r => r.customer_id === cust.id).forEach(ret => {
                txs.push({ date: ret.date, type: "مرتجع مبيعات", ref: "#" + ret.id, debit: 0, credit: ret.total, amount: ret.total, is_cash: true, details: "مرتجع بضاعة" });
            });
            this.payments.filter(p => p.customer_id === cust.id).forEach(pay => {
                txs.push({ 
                    id: pay.id, 
                    date: pay.date, 
                    type: "سداد دفعة", 
                    ref: pay.method || "كاش", 
                    debit: 0, 
                    credit: pay.amount, 
                    amount: pay.amount, 
                    is_cash: true, 
                    is_payment: true, 
                    raw_payment: pay, 
                    details: pay.description || (pay.method ? "طريقة الدفع: " + pay.method : "")
                });
            });
            txs.sort((a,b) => new Date(a.date) - new Date(b.date));
            let runningBalance = 0;
            txs.forEach(tx => {
                runningBalance += tx.debit;
                runningBalance -= tx.credit;
                tx.balance = runningBalance;
            });
            this.customerTransactions = txs;
            cust.balance = runningBalance;
            this.saveData();
            this.currentTab = "customer_statement";
        },

        getItem(id) {
            if (id === undefined || id === null) return null;
            let sId = String(id).trim();
            return this.inventory.find(i => String(i.id).trim() === sId) || null;
        },
        getItemName(id, line = null) {
            if (line && line.item_name) return line.item_name;
            let item = this.getItem(id);
            return item ? item.name : (line && line.name ? line.name : "صنف غير معروف");
        },
        getItemCarModel(id, line = null) {
            if (line && line.car_model) return line.car_model;
            let item = this.getItem(id);
            return item ? (item.car_model || "") : "";
        },
        getCustomerName(id) { 
            let cust = this.customers.find(c => String(c.id).trim() === String(id).trim()); 
            return cust ? cust.name : "عميل محذوف"; 
        },
        getInvoiceDiscountAmount(inv) {
            if (!inv) return 0;
            if (inv.discount_amount !== undefined && inv.discount_amount !== null && !isNaN(Number(inv.discount_amount))) {
                return Number(inv.discount_amount);
            }
            let sub = Number(inv.subtotal) || 0;
            let disc = Number(inv.discount) || 0;
            if (disc > 0 && sub > 0) {
                return Math.round((sub * disc) / 100);
            }
            return 0;
        },
        getInvoiceEffectiveDiscountRate(inv) {
            if (!inv) return 0;
            let sub = Number(inv.subtotal) || 0;
            if (sub <= 0) return 0;
            let discAmt = this.getInvoiceDiscountAmount(inv);
            return Math.min(1, Math.max(0, discAmt / sub));
        },
        setDiscountType(type) {
            if (this.newInvoiceDiscountType === type) return;
            let sub = this.newInvoiceSubTotal;
            let currentVal = Number(this.newInvoiceDiscount) || 0;
            if (currentVal > 0 && sub > 0) {
                if (type === 'amount') {
                    this.newInvoiceDiscount = Math.round((sub * Math.min(100, currentVal)) / 100);
                } else {
                    this.newInvoiceDiscount = Number(((Math.min(sub, currentVal) / sub) * 100).toFixed(1));
                }
            }
            this.newInvoiceDiscountType = type;
        },
        getInvoiceReturns(invoice) {
            if (!invoice) return [];
            // 1. Direct matches by invoice_id
            let directReturns = this.returns.filter(r => r.invoice_id === invoice.id);
            if (directReturns.length > 0) return directReturns;

            // 2. Fallback matching for returns created without explicit invoice_id (such as user's current return)
            let custInvs = this.invoices.filter(i => i.customer_id === invoice.customer_id);
            if (custInvs.length === 1) {
                return this.returns.filter(r => r.customer_id === invoice.customer_id && (!r.invoice_id || r.invoice_id === invoice.id));
            }

            // If customer has multiple invoices, match returns of this customer that contain items in this invoice
            let invItemIds = new Set((invoice.items || []).map(line => line.item_id));
            return this.returns.filter(r => {
                if (r.invoice_id && r.invoice_id !== invoice.id) return false;
                if (r.customer_id !== invoice.customer_id) return false;
                return (r.items || []).some(line => invItemIds.has(line.item_id));
            });
        },
        getInvoiceReturnSummary(invoice) {
            if (!invoice) {
                return {
                    returnsCount: 0,
                    returnTotal: 0,
                    returnedItemsMap: {},
                    returnRecords: [],
                    netTotal: 0,
                    remainingDue: 0,
                    excessCredit: 0
                };
            }
            const returnsList = this.getInvoiceReturns(invoice);
            let returnTotal = 0;
            let returnedItemsMap = {};

            returnsList.forEach(ret => {
                let actualRetVal = Number(ret.total) || 0;
                returnTotal += actualRetVal;

                (ret.items || []).forEach(line => {
                    const qty = Number(line.quantity) || 0;
                    const price = Number(line.price) || 0;
                    const lineVal = qty * price;

                    if (!returnedItemsMap[line.item_id]) {
                        returnedItemsMap[line.item_id] = { quantity: 0, total: 0 };
                    }
                    returnedItemsMap[line.item_id].quantity += qty;
                    returnedItemsMap[line.item_id].total += lineVal;
                });
            });

            const originalTotal = Number(invoice.total) || 0;
            const paid = Number(invoice.paid) || 0;
            const netTotal = Math.max(0, originalTotal - returnTotal);
            const remainingDue = Math.max(0, netTotal - paid);
            const excessCredit = Math.max(0, paid - netTotal);

            return {
                returnsCount: returnsList.length,
                returnTotal: returnTotal,
                returnedItemsMap: returnedItemsMap,
                returnRecords: returnsList,
                netTotal: netTotal,
                remainingDue: remainingDue,
                excessCredit: excessCredit
            };
        },
        getInvoiceProfit(inv) {
            if (!inv) return 0;
            const summary = this.getInvoiceReturnSummary(inv);
            const discountRate = this.getInvoiceEffectiveDiscountRate(inv);
            let profit = 0;

            (inv.items || []).forEach(line => {
                const itemObj = this.getItem(line.item_id);
                const cost = (line.cost_price !== undefined && line.cost_price !== null && !isNaN(Number(line.cost_price)))
                    ? Number(line.cost_price)
                    : (itemObj ? (Number(itemObj.cost_price) || 0) : 0);
                
                const retInfo = summary.returnedItemsMap[line.item_id];
                const returnedQty = retInfo ? retInfo.quantity : 0;
                const netQty = Math.max(0, (Number(line.quantity) || 0) - returnedQty);

                let lineRev = (netQty * Number(line.price)) * (1 - discountRate);
                let lineCost = netQty * cost;
                profit += (lineRev - lineCost);
            });

            return Math.round(profit);
        },
        createReturnFromInvoice(inv) {
            if (!inv) return;
            this.newReturn = {
                customer_id: inv.customer_id,
                invoice_id: inv.id,
                items: []
            };
            this.currentTab = 'new_return';
        },
        addInvoiceLineToReturn(line) {
            let existingLine = this.newReturn.items.find(l => l.item_id === line.item_id);
            if (existingLine) {
                if (existingLine.quantity < line.quantity) {
                    existingLine.quantity++;
                } else {
                    alert("لا يمكن إرجاع كمية أكبر من الكمية الموجودة في الفاتورة (" + line.quantity + " قطعة)");
                }
            } else {
                this.newReturn.items.push({
                    item_id: line.item_id,
                    quantity: 1,
                    price: line.price,
                    cost_price: line.cost_price || 0,
                    max_qty: line.quantity
                });
            }
        },
        getCustomerTotalPurchases(id) {
            return this.invoices.filter(inv => inv.customer_id === id).reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);
        },
        getCustomerTotalReturns(id) {
            return this.returns.filter(r => r.customer_id === id).reduce((sum, r) => sum + (Number(r.total) || 0), 0);
        },
        getCustomerTotalPaid(id) {
            return this.payments.filter(p => p.customer_id === id).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        },
        getCustomerCalculatedBalance(id) {
            return this.getCustomerTotalPurchases(id) - this.getCustomerTotalReturns(id) - this.getCustomerTotalPaid(id);
        },
        reconcileCustomerBalances(showAlert = false) {
            this.customers.forEach(cust => {
                cust.balance = this.getCustomerCalculatedBalance(cust.id);
            });
            this.saveData();
            if (showAlert) {
                alert("تم تدقيق ومزامنة حسابات وأرصدة جميع العملاء بنجاح وفقاً للفواتير والتحصيلات والمرتجعات!");
            }
        },
        reconcileInventoryWithInvoices(showAlert = false) {
            let soldMap = {};
            this.invoices.forEach(inv => {
                (inv.items || []).forEach(line => {
                    let idKey = String(line.item_id).trim();
                    soldMap[idKey] = (soldMap[idKey] || 0) + (Number(line.quantity) || 0);
                });
            });

            let returnMap = {};
            this.returns.forEach(ret => {
                (ret.items || []).forEach(line => {
                    let idKey = String(line.item_id).trim();
                    returnMap[idKey] = (returnMap[idKey] || 0) + (Number(line.quantity) || 0);
                });
            });

            let baseMap = {};
            if (typeof hardcodedInventory !== 'undefined' && Array.isArray(hardcodedInventory)) {
                hardcodedInventory.forEach(h => {
                    let idKey = String(h.id).trim();
                    baseMap[idKey] = Number(h.quantity) || 0;
                });
            }

            let totalSoldPieces = 0;
            let totalReturnedPieces = 0;
            Object.values(soldMap).forEach(v => totalSoldPieces += v);
            Object.values(returnMap).forEach(v => totalReturnedPieces += v);

            this.inventory.forEach(item => {
                let idKey = String(item.id).trim();
                let sold = soldMap[idKey] || 0;
                let returned = returnMap[idKey] || 0;
                let netSold = sold - returned;

                let baseQty;
                if (item.manual_override) {
                    baseQty = item.initial_quantity !== undefined ? Number(item.initial_quantity) : ((Number(item.quantity) || 0) + netSold);
                    item.initial_quantity = baseQty;
                } else if (item.initial_quantity !== undefined && item.initial_quantity !== null && !isNaN(Number(item.initial_quantity))) {
                    baseQty = Number(item.initial_quantity);
                } else if (baseMap[idKey] !== undefined) {
                    baseQty = baseMap[idKey];
                    item.initial_quantity = baseQty;
                } else {
                    baseQty = (Number(item.quantity) || 0) + netSold;
                    item.initial_quantity = baseQty;
                }

                item.quantity = Math.max(0, baseQty - netSold);
            });

            this.saveData();

            if (showAlert) {
                let remainingPieces = this.inventory.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
                let basePieces = this.inventory.reduce((sum, i) => sum + (Number(i.initial_quantity) || 0), 0);
                alert(
                    "تم تدقيق ومزامنة المخزون مع الفواتير بنجاح!\n\n" +
                    "• إجمالي الوارد الكلي (الأساسي): " + basePieces.toLocaleString() + " قطعة\n" +
                    "• إجمالي المباع في الفواتير: " + totalSoldPieces.toLocaleString() + " قطعة\n" +
                    "• إجمالي المرتجعات: " + totalReturnedPieces.toLocaleString() + " قطعة\n" +
                    "• صافي المتبقي الفعلي في المخزن: " + remainingPieces.toLocaleString() + " قطعة\n\n" +
                    "تم تحديث جرد المخزن والأرصدة الحالية بدقة 100%!"
                );
            }
        },

        saveData() {
            localStorage.setItem('almahaba_inventory', JSON.stringify(this.inventory));
            localStorage.setItem('almahaba_customers', JSON.stringify(this.customers));
            localStorage.setItem('almahaba_invoices', JSON.stringify(this.invoices));
            localStorage.setItem('almahaba_payments', JSON.stringify(this.payments));
            localStorage.setItem('almahaba_returns', JSON.stringify(this.returns));
            localStorage.setItem('almahaba_expenses', JSON.stringify(this.expenses));
            localStorage.setItem('almahaba_financial_settings', JSON.stringify(this.financialSettings));
        },
        saveExpense() {
            if (!this.newExpense.amount || Number(this.newExpense.amount) <= 0) {
                alert("يرجى إدخال مبلغ المصروف بشكل صحيح.");
                return;
            }
            if (!this.newExpense.category) {
                alert("يرجى اختيار بند المصروف.");
                return;
            }
            const exp = {
                id: Date.now().toString(),
                date: this.newExpense.date || new Date().toISOString().slice(0, 10),
                category: this.newExpense.category,
                amount: Number(this.newExpense.amount),
                notes: this.newExpense.notes ? this.newExpense.notes.trim() : '',
                payment_method: this.newExpense.payment_method || 'كاش'
            };
            this.expenses.push(exp);
            this.saveData();
            this.newExpense.amount = null;
            this.newExpense.notes = '';
            alert("تم تسجيل المصروف بنجاح وترحيله إلى قائمة الدخل والكاش فلو!");
        },
        deleteExpense(expId) {
            if (!confirm("هل أنت متأكد من حذف هذا المصروف؟")) return;
            const index = this.expenses.findIndex(e => e.id === expId);
            if (index !== -1) {
                this.expenses.splice(index, 1);
                this.saveData();
            }
        },
        saveFinancialSettings() {
            this.saveData();
            this.showFinancialSettingsModal = false;
            alert("تم حفظ إعدادات رأس المال والأرصدة الافتتاحية بنجاح، وتحديث القوائم المالية فوراً!");
        },
        downloadFinancialStatementPDF(event) {
            this.generateDynamicPDF("financial-statements-content", "القوائم_المالية_شركة_المحبة", event);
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
                            let colS = sRow.findIndex(c => c.includes("الصنف"));
                            let colQ = sRow.findIndex(c => c.includes("المعتمد"));
                            let colM = sRow.findIndex(c => c.includes("الموديل"));
                            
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

                            if (itemName && !isNaN(qty) && qty > 0 && !itemName.includes("الموديل") && !itemName.includes("الصنف")) {
                                
                                let normalizeText = (text) => {
                                    if(!text) return "";
                                    return text.toString().toLowerCase().trim()
                                        .replace(/ة/g, 'ه')
                                        .replace(/[أإآ]/g, 'ا')
                                        .replace(/ي/g, 'ى')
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
                    let msg = "تم إنشاء " + newInvoicesCount + " فواتير لعملاء التوزيع بنجاح!\n";
                    if (missingItems.length > 0) {
                        msg += "\nملاحظة: بعض الأصناف لم يتم العثور عليها في المخزن وتجاهلها:\n" + missingItems.join("، ");
                    }
                    alert(msg);
                    
                } catch(err) {
                    console.error(err);
                    alert("حدث خطأ أثناء الاستيراد.");
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        },
        saveNewItem() {
            if (!this.newItem.name || this.newItem.cost_price == null) return alert("يرجى إدخال البيانات المطلوبة");
            let qty = Number(this.newItem.quantity) || 0;
            this.inventory.push({ 
                id: Date.now().toString(), 
                name: this.newItem.name, 
                car_model: this.newItem.car_model, 
                cost_price: Number(this.newItem.cost_price), 
                sell_price: Number(this.newItem.sell_price), 
                quantity: qty,
                initial_quantity: qty
            });
            this.saveData();
            this.showAddItemModal = false;
            this.newItem = { name: '', car_model: '', cost_price: null, sell_price: null, quantity: null };
        },
        editItem(item) {
            let parseNum = (val) => {
                if (val === null || val === undefined || val === '') return 0;
                let str = val.toString().replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
                let num = parseFloat(str.replace(/[^0-9.-]/g, ''));
                return isNaN(num) ? 0 : num;
            };

            let sold = this.invoices.reduce((sum, inv) => {
                let line = (inv.items || []).find(l => l.item_id === item.id);
                return sum + (line ? parseNum(line.quantity) : 0);
            }, 0);
            let returned = this.returns.reduce((sum, ret) => {
                let line = (ret.items || []).find(l => l.item_id === item.id);
                return sum + (line ? parseNum(line.quantity) : 0);
            }, 0);
            let netSold = sold - returned;

            this.editItemData = { 
                id: item.id,
                name: item.name,
                car_model: item.car_model || '',
                cost_price: item.cost_price,
                sell_price: item.sell_price,
                quantity: item.quantity,
                netSold: netSold,
                originalQty: item.quantity
            };
            this.showEditItemModal = true;
        },
        saveEditedItem() {
            if (!this.editItemData.name || this.editItemData.cost_price == null) {
                return alert("يرجى إدخال البيانات المطلوبة");
            }
            let index = this.inventory.findIndex(i => i.id === this.editItemData.id);
            if (index !== -1) {
                let parseNum = (val) => {
                    if (val === null || val === undefined || val === '') return 0;
                    let str = val.toString().replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
                    let num = parseFloat(str.replace(/[^0-9.-]/g, ''));
                    return isNaN(num) ? 0 : num;
                };

                let newQty = parseNum(this.editItemData.quantity);
                let cost = parseNum(this.editItemData.cost_price);
                let sell = parseNum(this.editItemData.sell_price);

                let sold = this.invoices.reduce((sum, inv) => {
                    let line = (inv.items || []).find(l => l.item_id === this.editItemData.id);
                    return sum + (line ? parseNum(line.quantity) : 0);
                }, 0);
                let returned = this.returns.reduce((sum, ret) => {
                    let line = (ret.items || []).find(l => l.item_id === this.editItemData.id);
                    return sum + (line ? parseNum(line.quantity) : 0);
                }, 0);
                let netSold = sold - returned;

                let updatedInitial = newQty + netSold;

                this.inventory[index] = { 
                    ...this.inventory[index], 
                    name: this.editItemData.name.trim(), 
                    car_model: (this.editItemData.car_model || '').trim(), 
                    cost_price: cost, 
                    sell_price: sell, 
                    quantity: newQty,
                    initial_quantity: updatedInitial,
                    manual_override: true
                };

                if (this.activeItemForHistory && this.activeItemForHistory.id === this.editItemData.id) {
                    this.activeItemForHistory = this.inventory[index];
                }

                this.saveData();
                this.showEditItemModal = false;
                alert("تم حفظ وتثبيت تعديل الصنف والكمية بنجاح! الرصيد المتاح الحالي: " + newQty);
            }
        },
        viewItemSalesHistory(item) {
            if (!item) return;
            this.activeItemForHistory = item;
            this.showItemSalesHistoryModal = true;
        },
        viewInvoiceFromHistory(invId) {
            let inv = this.invoices.find(i => i.id === invId);
            if (inv) {
                this.showItemSalesHistoryModal = false;
                this.viewInvoice(inv);
            }
        },
        viewCustomerFromHistory(custId) {
            let cust = this.customers.find(c => c.id === custId);
            if (cust) {
                this.showItemSalesHistoryModal = false;
                this.viewCustomerStatement(cust);
            }
        },
        deleteItem(id) {
            if(confirm("هل أنت متأكد من مسح هذا الصنف؟")) {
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
                if(!confirm("تنبيه هام جداً: هذا العميل (" + cust.name + ") له فواتير أو رصيد ديون أو مدفوعات مسجلة على السيستم!\n\nهل أنت متأكد تماماً من مسحه؟ (ملاحظة: ستظل فواتيره القديمة تظهر باسم 'عميل غير معروف')")) return;
            } else {
                if(!confirm("هل أنت متأكد من مسح العميل: " + cust.name + "؟")) return;
            }
            
            this.customers = this.customers.filter(c => c.id !== id);
            this.saveData();
            alert("تم مسح العميل بنجاح.");
        },
        openPaymentModal(cust) { 
            this.activeCustomerForPayment = cust; 
            this.paymentAmount = null; 
            this.paymentMethod = 'كاش'; 
            this.paymentDate = new Date().toISOString().slice(0, 10);
            this.paymentNotes = '';
            this.showPaymentModal = true; 
        },
        savePayment() {
            if (!this.paymentAmount || this.paymentAmount <= 0) {
                alert("يرجى إدخال مبلغ صحيح أكبر من الصفر.");
                return;
            }
            let cust = this.customers.find(c => c.id === this.activeCustomerForPayment.id);
            if (cust) {
                let payDate = this.paymentDate ? new Date(this.paymentDate).toISOString() : new Date().toISOString();
                this.payments.push({ 
                    id: Date.now().toString(), 
                    customer_id: cust.id, 
                    amount: Number(this.paymentAmount), 
                    method: this.paymentMethod || 'كاش', 
                    date: payDate,
                    description: this.paymentNotes ? this.paymentNotes.trim() : ''
                });
                this.reconcileCustomerBalances(false);
            }
            this.saveData();
            this.showPaymentModal = false;
            if (this.currentTab === 'customer_statement' && this.activeCustomerStatement) {
                let updatedCust = this.customers.find(c => c.id === this.activeCustomerStatement.id);
                if (updatedCust) this.viewCustomerStatement(updatedCust);
            }
            alert("تم تسجيل السداد وتحديث رصيد العميل بنجاح.");
        },
        openEditPaymentModal(pay) {
            if (!pay) return;
            this.editPaymentData = {
                id: pay.id,
                customer_id: pay.customer_id,
                amount: Number(pay.amount),
                method: pay.method || 'كاش',
                date: pay.date ? pay.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
                description: pay.description || ''
            };
            this.showEditPaymentModal = true;
        },
        saveEditedPayment() {
            if (!this.editPaymentData.amount || this.editPaymentData.amount <= 0) {
                alert("يرجى إدخال مبلغ صحيح أكبر من الصفر.");
                return;
            }
            let payIndex = this.payments.findIndex(p => p.id === this.editPaymentData.id);
            if (payIndex === -1) return;

            let oldPay = this.payments[payIndex];
            let newDate = this.editPaymentData.date ? new Date(this.editPaymentData.date).toISOString() : oldPay.date;

            // Check if this payment was linked to an invoice (e.g. description includes "سداد من فاتورة #...")
            if (oldPay.description && oldPay.description.startsWith("سداد من فاتورة #")) {
                let invId = oldPay.description.replace("سداد من فاتورة #", "").split(" ")[0].split("-")[0].trim();
                let inv = this.invoices.find(i => i.id === invId);
                if (inv) {
                    inv.paid = Number(this.editPaymentData.amount);
                    inv.payment_method = this.editPaymentData.method;
                }
            }

            this.payments[payIndex] = {
                ...oldPay,
                amount: Number(this.editPaymentData.amount),
                method: this.editPaymentData.method,
                date: newDate,
                description: this.editPaymentData.description
            };

            this.reconcileCustomerBalances(false);
            this.saveData();

            if (this.currentTab === 'customer_statement' && this.activeCustomerStatement) {
                let updatedCust = this.customers.find(c => c.id === this.activeCustomerStatement.id);
                if (updatedCust) this.viewCustomerStatement(updatedCust);
            }

            this.showEditPaymentModal = false;
            alert("تم تعديل عملية السداد بنجاح وتحديث الحسابات.");
        },
        deletePayment(payId, skipConfirm = false) {
            let pay = this.payments.find(p => p.id === payId);
            if (!pay) return;
            let custName = this.getCustomerName(pay.customer_id);
            if (!skipConfirm && !confirm("هل أنت متأكد من حذف عملية السداد هذه؟\nالعميل: " + custName + "\nالمبلغ: " + pay.amount + " ج.م\nالتاريخ: " + new Date(pay.date).toLocaleDateString('ar-EG') + "\n\nتنبيه: سيتم إعادة هذا المبلغ لمديونية العميل تلقائياً دون أي تأثير على المخزن.")) {
                return;
            }

            if (pay.description && pay.description.startsWith("سداد من فاتورة #")) {
                let invId = pay.description.replace("سداد من فاتورة #", "").trim();
                let inv = this.invoices.find(i => i.id === invId);
                if (inv) {
                    inv.paid = 0;
                }
            }

            this.payments = this.payments.filter(p => p.id !== payId);
            this.reconcileCustomerBalances(false);
            this.saveData();

            if (this.currentTab === 'customer_statement' && this.activeCustomerStatement) {
                let updatedCust = this.customers.find(c => c.id === this.activeCustomerStatement.id);
                if (updatedCust) this.viewCustomerStatement(updatedCust);
            }

            alert("تم حذف عملية السداد وتحديث حساب العميل بنجاح.");
        },
        
        increaseInvoiceItemQty(line) {
            let item = this.inventory.find(i => i.id === line.item_id);
            if (item && item.quantity <= line.quantity) {
                alert("تنبيه: لا يوجد رصيد كافي في المخزن! المتاح: " + item.quantity);
            } else {
                line.quantity++;
            }
        },
        validateInvoiceItemQty(line) {
            let item = this.inventory.find(i => i.id === line.item_id);
            if (!item) return;
            if (line.quantity > item.quantity) {
                alert("تنبيه: الكمية المطلوبة غير متوفرة! تم تعديل الكمية إلى أقصى حد متاح وهو: " + item.quantity);
                line.quantity = item.quantity;
            }
            if (line.quantity < 1 || isNaN(line.quantity)) line.quantity = 1;
        },
        addSpecificItemToInvoice(item) {
            if (this.selectedItemQty <= 0) this.selectedItemQty = 1;
            let existingLine = this.newInvoice.items.find(line => String(line.item_id).trim() === String(item.id).trim());
            let requestedQty = existingLine ? existingLine.quantity + this.selectedItemQty : this.selectedItemQty;
            
            if (item.quantity < requestedQty) {
                return alert("تنبيه: الكمية المطلوبة غير متوفرة في المخزن! المتاح: " + item.quantity);
            }
            if (existingLine) {
                existingLine.quantity += this.selectedItemQty;
            } else {
                this.newInvoice.items.push({ 
                    item_id: item.id, 
                    item_name: item.name,
                    car_model: item.car_model,
                    quantity: this.selectedItemQty, 
                    price: item.sell_price, 
                    cost_price: item.cost_price 
                });
            }
            
            // Re-sort items by car_model so they are grouped together automatically!
            this.newInvoice.items.sort((a, b) => {
                let itemA = this.getItem(a.item_id);
                let itemB = this.getItem(b.item_id);
                let modelA = (itemA && itemA.car_model) ? itemA.car_model.toString() : (a.car_model || "");
                let modelB = (itemB && itemB.car_model) ? itemB.car_model.toString() : (b.car_model || "");
                return modelA.localeCompare(modelB, "ar");
            });

            this.invoiceSearchQuery = ""; 
            this.selectedItemQty = 1;
            this.showInvoiceDropdown = false;
        },
        addItemToInvoice() {
            if (!this.selectedItemForInvoice || this.selectedItemQty <= 0) return;
            let item = this.getItem(this.selectedItemForInvoice);
            if (item) this.addSpecificItemToInvoice(item);
        },
        addSpecificItemToReturn(item) {
            if (this.selectedItemReturnQty <= 0) this.selectedItemReturnQty = 1;
            let existingLine = this.newReturn.items.find(line => String(line.item_id).trim() === String(item.id).trim());
            if (existingLine) {
                existingLine.quantity += this.selectedItemReturnQty;
            } else {
                this.newReturn.items.push({ 
                    item_id: item.id, 
                    item_name: item.name,
                    car_model: item.car_model,
                    quantity: this.selectedItemReturnQty, 
                    price: item.sell_price, 
                    cost_price: item.cost_price 
                });
            }
            this.returnSearchQuery = '';
            this.selectedItemReturnQty = 1;
            this.showReturnDropdown = false;
        },
        addItemToReturn() {
            if (!this.selectedItemForReturn || this.selectedItemReturnQty <= 0) return;
            let item = this.getItem(this.selectedItemForReturn);
            if (item) this.addSpecificItemToReturn(item);
        },
        saveInvoice() {
            if (!this.newInvoice.customer_id) return alert("يرجى اختيار عميل");
            if (this.newInvoice.items.length === 0) return alert("الفاتورة فارغة");
            let subtotal = this.newInvoiceSubTotal;
            let discountAmt = this.newInvoiceDiscountAmount;
            let discountPct = this.newInvoiceDiscountPercent;
            let total = this.newInvoiceTotal;

            this.newInvoice.items.forEach(line => { 
                let item = this.getItem(line.item_id); 
                if(item) { item.quantity -= line.quantity; } 
            });
            
            let cust = this.customers.find(c => String(c.id).trim() === String(this.newInvoice.customer_id).trim());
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
                        description: "سداد من فاتورة #" + invId 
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
                discount: discountPct, 
                discount_amount: discountAmt,
                discount_type: this.newInvoiceDiscountType,
                discount_value: Number(this.newInvoiceDiscount) || 0,
                total: total,
                paid: (this.newInvoicePaid || 0),
                payment_method: this.newInvoicePaymentMethod
            };
            this.invoices.push(inv); this.saveData();
            this.activeInvoice = inv; this.currentTab = 'print_invoice';
            this.newInvoice = { customer_id: '', items: [] };
            this.newInvoiceDiscount = 0;
            this.newInvoiceDiscountType = 'percent';
            this.newInvoicePaid = 0;
            this.newInvoicePaymentMethod = 'كاش';
        },
        viewInvoice(inv) { this.activeInvoice = inv; this.currentTab = 'print_invoice'; },
        viewInvoiceById(invId) {
            let inv = this.invoices.find(i => String(i.id).trim() === String(invId).trim());
            if (inv) {
                this.viewInvoice(inv);
            } else {
                alert('لم يتم العثور على الفاتورة رقم #' + invId);
            }
        },
        editInvoice(inv) {
            if(!confirm("جاري فتح الفاتورة للتعديل. يرجى الانتباه: لن يتم الحفظ إلا إذا ضغطت على (حفظ الفاتورة) مرة أخرى.")) return;
            this.newInvoice = { customer_id: inv.customer_id, items: JSON.parse(JSON.stringify(inv.items)) };
            this.newInvoiceDiscountType = inv.discount_type || 'percent';
            this.newInvoiceDiscount = inv.discount_value !== undefined 
                ? inv.discount_value 
                : (inv.discount_type === 'amount' && inv.discount_amount ? inv.discount_amount : (inv.discount || 0));
            this.newInvoicePaid = inv.paid || 0;
            this.newInvoicePaymentMethod = inv.payment_method || "كاش";
            this.deleteInvoice(inv.id, true);
            this.currentTab = "new_invoice";
        },

        deleteInvoice(invId, skipConfirm = false) {
            if(!skipConfirm && !confirm("هل أنت متأكد من مسح هذه الفاتورة؟ سيتم إرجاع البضاعة للمخزن وحذف مديونيتها وأي سداد تم عليها.")) return;
            let index = this.invoices.findIndex(inv => String(inv.id).trim() === String(invId).trim());
            if (index === -1) return;
            let inv = this.invoices[index];
            
            // Revert Inventory
            inv.items.forEach(line => {
                let item = this.getItem(line.item_id);
                if (item) item.quantity += line.quantity;
            });
            
            // Revert Customer Balance and delete auto-payments
            let cust = this.customers.find(c => String(c.id).trim() === String(inv.customer_id).trim());
            if (cust) {
                cust.balance -= inv.total;
                let relatedPayments = this.payments.filter(p => p.description && p.description.startsWith("سداد من فاتورة #" + invId));
                relatedPayments.forEach(rp => { cust.balance += (Number(rp.amount) || 0); });
                this.payments = this.payments.filter(p => !(p.description && p.description.startsWith("سداد من فاتورة #" + invId)));
            }
            
            this.invoices.splice(index, 1);
            this.saveData();
            if(!skipConfirm) { this.currentTab = "invoices"; }
        },
        generateDynamicPDF(elementId, filenamePrefix, event, onFinish) {
            const element = document.getElementById(elementId);
            if (!element) {
                if (typeof onFinish === 'function') onFinish();
                return Promise.resolve();
            }
            
            let btn = (event && (event.target || event.currentTarget)) || (window.event && (window.event.target || window.event.currentTarget));
            if (btn && btn.tagName !== 'BUTTON') {
                btn = btn.closest('button') || btn;
            }
            let originalText = btn ? btn.innerHTML : "";
            if (btn) {
                btn.innerHTML = "<i class='fas fa-spinner fa-spin mr-1'></i> جاري استخراج PDF بالكامل...";
                btn.disabled = true;
            }

            // Top Cutoff Protection - scroll to top before taking snapshot
            const origScrollY = window.scrollY;
            window.scrollTo(0, 0);

            // RTL & Direction Preservation
            const origBodyDir = document.body.getAttribute("dir") || "rtl";
            const origElementDir = element.getAttribute("dir") || "";
            document.body.setAttribute("dir", "ltr");
            element.setAttribute("dir", "rtl");
            element.classList.add("is-generating-pdf");

            // Horizontal & Width Protection
            const origOverflow = element.style.overflow;
            const origWidth = element.style.width;
            const origMaxWidth = element.style.maxWidth;
            element.style.overflow = "visible";
            element.style.width = "auto";
            element.style.maxWidth = "none";

            // Temporarily unconstrain ancestor containers (e.g. max-w-4xl, max-w-5xl, drawers)
            const modifiedAncestors = [];
            let curr = element.parentElement;
            while (curr && curr !== document.body) {
                if (curr.style) {
                    modifiedAncestors.push({
                        el: curr,
                        maxWidth: curr.style.maxWidth,
                        overflow: curr.style.overflow,
                        width: curr.style.width
                    });
                    curr.style.maxWidth = 'none';
                    curr.style.overflow = 'visible';
                }
                curr = curr.parentElement;
            }

            // Temporarily unclip any overflow wrappers inside the report
            const overflowWrappers = element.querySelectorAll('.overflow-x-auto, .overflow-y-auto, .overflow-auto');
            overflowWrappers.forEach(w => {
                w.dataset.origOverflow = w.style.overflow;
                w.style.overflow = "visible";
            });

            return new Promise((resolve, reject) => {
                setTimeout(() => {
                    try {
                        const totalHeight = element.scrollHeight || element.offsetHeight || 1000;
                        const totalWidth = element.scrollWidth || element.offsetWidth || 800;

                        // Explicit report orientation map
                        const landscapeReports = [
                            'purchase-order-content',
                            'inventory-report-content',
                            'reorder-radar-content',
                            'pareto-abc-content',
                            'cash-bridge-content',
                            'balance-plan-content',
                            'financial-statements-content',
                            'item-analytics-content',
                            'inflation-report-content'
                        ];

                        const portraitReports = [
                            'statement-content',
                            'invoice-content',
                            'price-list-content',
                            'customers-report-content',
                            'executive-brief-content',
                            'dashboard-report-content'
                        ];

                        let isWide = landscapeReports.includes(elementId);
                        if (!isWide && !portraitReports.includes(elementId)) {
                            const theadThs = element.querySelectorAll("thead tr:first-child th").length;
                            isWide = theadThs > 8 || totalWidth > 1050;
                        }
                        const orientation = isWide ? "landscape" : "portrait";

                        // Scale protection: Strictly prevent exceeding the browser canvas height limit (16,384px)
                        let customScale = 2; // Ultra sharp by default
                        if (totalHeight * customScale > 13500) {
                            customScale = Math.min(2, Math.max(0.55, 13000 / totalHeight));
                        }

                        const opt = { 
                            margin: isWide ? [0.2, 0.2, 0.2, 0.2] : [0.25, 0.25, 0.25, 0.25], 
                            filename: (filenamePrefix || "مستند_المحبة") + ".pdf", 
                            image: { type: "jpeg", quality: 0.98 }, 
                            pagebreak: { 
                                mode: ["css", "legacy"], 
                                avoid: [".page-break-avoid"] 
                            },
                            html2canvas: { 
                                scale: customScale, 
                                useCORS: true, 
                                logging: false,
                                scrollY: 0,
                                scrollX: 0,
                                backgroundColor: "#ffffff",
                                windowWidth: Math.max(element.scrollWidth || totalWidth, isWide ? 1120 : 800)
                            }, 
                            jsPDF: { 
                                unit: "in", 
                                format: "a4", 
                                orientation: orientation 
                            } 
                        };
                        
                        html2pdf().set(opt).from(element).save().then(() => {
                            cleanup();
                            resolve();
                        }).catch(err => {
                            console.error("PDF Generation error:", err);
                            cleanup();
                            reject(err);
                        });
                    } catch (err) {
                        console.error("PDF Setup error:", err);
                        cleanup();
                        reject(err);
                    }
                }, 150);

                function cleanup() {
                    element.classList.remove("is-generating-pdf");
                    document.body.setAttribute("dir", origBodyDir);
                    if (origElementDir) {
                        element.setAttribute("dir", origElementDir);
                    } else {
                        element.removeAttribute("dir");
                    }
                    element.style.overflow = origOverflow;
                    element.style.width = origWidth;
                    element.style.maxWidth = origMaxWidth;

                    // Restore ancestor styles
                    modifiedAncestors.forEach(a => {
                        a.el.style.maxWidth = a.maxWidth;
                        a.el.style.overflow = a.overflow;
                        a.el.style.width = a.width;
                    });

                    // Restore overflow wrappers
                    overflowWrappers.forEach(w => {
                        w.style.overflow = w.dataset.origOverflow || "";
                    });

                    window.scrollTo(0, origScrollY);
                    
                    if (btn) {
                        btn.innerHTML = originalText;
                        btn.disabled = false;
                    }

                    if (typeof onFinish === 'function') {
                        try { onFinish(); } catch(e){}
                    }
                }
            });
        },
        printWithTitle(newTitle) {
            let originalTitle = document.title;
            document.title = newTitle;
            window.print();
            const restore = () => {
                document.title = originalTitle;
                window.removeEventListener('afterprint', restore);
            };
            window.addEventListener('afterprint', restore);
            setTimeout(restore, 2000);
        },
        printCustomerStatement() {
            let custName = (this.activeCustomerStatement && this.activeCustomerStatement.name) ? this.activeCustomerStatement.name.trim() : "عميل";
            this.printWithTitle("كشف حساب " + custName);
        },
        printInvoice() {
            let custName = this.getCustomerName(this.activeInvoice?.customer_id) || "عميل_نقدي";
            let invId = this.activeInvoice?.id || "";
            this.printWithTitle("فاتورة " + custName + (invId ? " #" + invId : ""));
        },
        printCustomersReport() {
            this.printWithTitle("تقرير أرصدة العملاء");
        },
        printFinancialStatements() {
            this.printWithTitle("القوائم المالية والتحليل الختامي - شركة المحبة");
        },
        printInventoryReport() {
            let suffix = this.inventoryCarModelFilter ? " - " + this.inventoryCarModelFilter : " - شامل";
            this.printWithTitle("تقرير جرد المخزن" + suffix);
        },
        printPriceList() {
            let suffix = this.inventoryCarModelFilter ? " - " + this.inventoryCarModelFilter : " - شامل";
            this.printWithTitle("كشف أسعار قطع الغيار" + suffix);
        },
        downloadPDF(event) { 
            let custName = this.getCustomerName(this.activeInvoice?.customer_id) || "عميل_نقدي";
            let safeName = custName.replace(/[\/\\?%*:|"<>]/g, '').trim().replace(/\s+/g, "_");
            let invId = this.activeInvoice?.id ? "_" + this.activeInvoice.id : "";
            this.generateDynamicPDF("invoice-content", "فاتورة_" + safeName + invId, event); 
        },
        downloadCustomersReportPDF(event) { this.generateDynamicPDF("customers-report-content", "تقرير_العملاء", event); },
        downloadStatementPDF(event) { 
            let custName = (this.activeCustomerStatement && this.activeCustomerStatement.name) ? this.activeCustomerStatement.name.trim() : "عميل";
            let safeName = custName.replace(/[\/\\?%*:|"<>]/g, '').trim().replace(/\s+/g, "_");
            this.generateDynamicPDF("statement-content", "كشف_حساب_" + safeName, event); 
        },
        downloadInventoryReportPDF(event) { 
            let suffix = this.inventoryCarModelFilter ? "_" + this.inventoryCarModelFilter.replace(/\s+/g, "_") : "_شامل";
            this.generateDynamicPDF("inventory-report-content", "تقرير_المخزن" + suffix, event); 
        },
        downloadPriceListPDF(event) { 
            let suffix = this.inventoryCarModelFilter ? "_" + this.inventoryCarModelFilter.replace(/\s+/g, "_") : "_شامل";
            this.generateDynamicPDF("price-list-content", "كشف_الأسعار" + suffix, event); 
        },
        downloadItemAnalyticsPDF(event) {
            let el = document.getElementById("analytics-pdf-header");
            if (el) el.style.display = "block";
            let suffix = this.analyticsCarModelFilter ? "_" + this.analyticsCarModelFilter.replace(/\s+/g, "_") : "_عام";
            this.generateDynamicPDF("item-analytics-content", "تقرير_حركة_الأصناف" + suffix, event, () => {
                if (el) el.style.display = "none";
            });
        },
        downloadDashboardReportPDF(event) {
            let el = document.getElementById("dashboard-report-content");
            if (!el) return;
            el.style.display = "block";
            let suffix = this.overviewCarModelFilter ? "_" + this.overviewCarModelFilter.replace(/\s+/g, "_") : "_شامل";
            this.generateDynamicPDF("dashboard-report-content", "تقرير_الداشبورد_ومعادلة_الاستثمار" + suffix, event, () => {
                if (el) el.style.display = "none";
            });
        },
        downloadInflationReportPDF(event) {
            let el = document.getElementById("inflation-report-content");
            if (!el) return;
            el.style.display = "block";
            let suffix = this.inflationCarModelFilter ? "_" + this.inflationCarModelFilter.replace(/\s+/g, "_") : "_شامل";
            this.generateDynamicPDF("inflation-report-content", "تقرير_درع_التضخم_وتكلفة_الإحلال" + suffix, event, () => {
                if (el) el.style.display = "none";
            });
        },
        syncOverviewFilter() {
            this.analyticsCarModelFilter = this.overviewCarModelFilter;
            this.inflationCarModelFilter = this.overviewCarModelFilter;
        },
        roundCommercialPrice(val) {
            val = Number(val) || 0;
            if (val <= 0) return 0;
            if (val < 50) {
                // للأصناف البسيطة جداً أقل من 50 ج.م تقرب لأقرب 5 جنيهات
                return Math.ceil(val / 5) * 5;
            }
            // تقريب تجاري ذكي للأعلى دائماً لتنتهي الأسعار إما بـ 50 أو 00 (مضاعفات الـ 50)
            // أمثلة: 2020 تصبح 2050 | 1070 تصبح 1100
            return Math.ceil(val / 50) * 50;
        },
        applyPriceIncrease(pct = 10) {
            pct = Number(pct);
            if (isNaN(pct) || pct < 0) {
                return alert("يرجى إدخال نسبة مئوية صحيحة");
            }
            if (pct === 0) {
                return this.revertPriceIncrease();
            }

            const confirmMsg = `هل أنت متأكد من تطبيق زيادة بنسبة ${pct}% مع التقريب التجاري لمضاعفات الـ 50 والـ 100 على جميع أصناف المخزن؟\n\n- الزيادة تطبق مباشرة على سعر البيع الأصلي لكل قطعة بصرف النظر عن التكلفة.\n- جميع الأسعار الجديدة ستنتهي بـ (50 أو 00) بدون أي كسور عشوائية.\n- يمكنك إلغاء هذه الزيادة واسترجاع الأسعار الأصلية في أي وقت بضغطة زر واحدة.`;

            if (!confirm(confirmMsg)) return;

            let origMap = {};
            if (Array.isArray(hardcodedInventory)) {
                hardcodedInventory.forEach(item => {
                    const key = (item.name || '').trim() + '|' + (item.car_model || '').trim();
                    origMap[key] = item.sell_price;
                });
            }

            let updatedCount = 0;
            this.inventory.forEach(item => {
                const key = (item.name || '').trim() + '|' + (item.car_model || '').trim();
                let base = Number(item.original_sell_price);
                if (!base || base <= 0) {
                    base = origMap[key] || Number(item.sell_price) || 0;
                }
                item.original_sell_price = base;

                if (base > 0) {
                    const rawNew = base * (1 + (pct / 100));
                    item.sell_price = this.roundCommercialPrice(rawNew);
                    updatedCount++;
                }
            });

            this.activePriceIncreasePct = pct;
            localStorage.setItem('almahaba_active_increase_pct', String(pct));
            this.saveData();
            this.showPriceAdjustmentModal = false;
            alert(`تم بنجاح تطبيق زيادة ${pct}% مع التقريب التجاري الذكي (مضاعفات 50 و 100) على (${updatedCount}) صنف بالمخزن!\n\nيمكنك في أي وقت إلغاء الزيادة واسترجاع الأسعار الأصلية بالضغط على زر "إلغاء الزيادة والعودة للأصل".`);
        },
        revertPriceIncrease() {
            if (!confirm("هل أنت متأكد من إلغاء الزيادة واسترجاع أسعار البيع الأصلية الأساسية لجميع الأصناف في المخزن؟")) return;

            let origMap = {};
            if (Array.isArray(hardcodedInventory)) {
                hardcodedInventory.forEach(item => {
                    const key = (item.name || '').trim() + '|' + (item.car_model || '').trim();
                    origMap[key] = item.sell_price;
                });
            }

            let revertedCount = 0;
            this.inventory.forEach(item => {
                const key = (item.name || '').trim() + '|' + (item.car_model || '').trim();
                let base = Number(item.original_sell_price);
                if (!base || base <= 0) {
                    base = origMap[key] || Number(item.sell_price) || 0;
                }
                if (base > 0) {
                    item.sell_price = base;
                    item.original_sell_price = base;
                    revertedCount++;
                }
            });

            this.activePriceIncreasePct = 0;
            localStorage.setItem('almahaba_active_increase_pct', '0');
            this.saveData();
            this.showPriceAdjustmentModal = false;
            alert(`تم بنجاح إلغاء الزيادة واسترجاع الأسعار الأصلية الأساسية لجميع الأصناف (${revertedCount} صنف) في المخزن.`);
        },
        applySingleItemInflation(itemRisk) {
            let item = this.inventory.find(i => i.id === itemRisk.id);
            if (!item) return;
            const oldSell = Number(item.sell_price) || 0;
            const newSell = itemRisk.recommendedSell;
            item.sell_price = newSell;
            this.saveData();
            alert(`تم تحديث وتأمين سعر بيع "${item.name}" من ${oldSell} ج.م إلى ${newSell} ج.م بنجاح!`);
        },
        applyInflationPricing(onlyAtRisk = false) {
            const metrics = this.inflationMetrics;
            const targetList = onlyAtRisk ? metrics.atRiskItems : metrics.items;

            if (!targetList || targetList.length === 0) {
                alert("لا توجد أصناف لتحديثها.");
                return;
            }

            const confirmMsg = `هل أنت متأكد من تطبيق زيادة بنسبة ${metrics.rate}% على سعر البيع الحالي لجميع الأصناف المعروضة (${targetList.length} صنف)؟\n\n- الزيادة تطبق مباشرة على سعر البيع الفعلي للصنف بصرف النظر عن التكلفة.\n- جميع الأسعار الجديدة ستنتهي بـ (50 أو 00) بدون أي كسور عشوائية.`;

            if (!confirm(confirmMsg)) return;

            let updatedCount = 0;
            targetList.forEach(riskItem => {
                let invItem = this.inventory.find(i => i.id === riskItem.id);
                if (invItem && riskItem.recommendedSell > 0) {
                    if (riskItem.recommendedSell !== (Number(invItem.sell_price) || 0)) {
                        invItem.sell_price = riskItem.recommendedSell;
                        updatedCount++;
                    }
                }
            });

            this.saveData();
            alert(`تم بنجاح تحديث وتطبيق زيادة الـ ${metrics.rate}% على (${updatedCount}) صنف مع التقريب التجاري الذكي (مضاعفات 50 و 100)!\nتم حفظ التغييرات فوراً في المخزن وكافة الكشوفات والتقارير.`);
        },

        saveReturn() {
            if (!this.newReturn.customer_id) return alert("يرجى اختيار العميل الذي استرجع البضاعة");
            if (this.newReturn.items.length === 0) return alert("لا يوجد أصناف في المرتجع");
            let total = this.newReturnTotal;
            
            // Re-stock in inventory
            this.newReturn.items.forEach(line => { 
                let item = this.inventory.find(i => i.id === line.item_id); 
                if (item) { item.quantity += line.quantity; } 
            });

            // Deduct from customer balance
            let cust = this.customers.find(c => c.id === this.newReturn.customer_id);
            if (cust) { cust.balance -= total; }

            // Determine matching invoice_id
            let invId = this.newReturn.invoice_id || '';
            if (!invId) {
                let custInvs = this.invoices.filter(i => i.customer_id === this.newReturn.customer_id);
                if (custInvs.length === 1) {
                    invId = custInvs[0].id;
                } else if (custInvs.length > 1) {
                    let retItemIds = new Set(this.newReturn.items.map(l => l.item_id));
                    let matched = custInvs.find(inv => (inv.items || []).some(l => retItemIds.has(l.item_id)));
                    if (matched) invId = matched.id;
                }
            }

            let retId = Date.now().toString().slice(-6);
            let ret = { 
                id: retId, 
                date: new Date().toISOString(), 
                customer_id: this.newReturn.customer_id, 
                invoice_id: invId,
                items: JSON.parse(JSON.stringify(this.newReturn.items)), 
                total: total 
            };
            this.returns.push(ret); 
            this.saveData();
            this.currentTab = "returns"; 
            this.newReturn = { customer_id: "", invoice_id: "", items: [] };
            alert("تم حفظ المرتجع بنجاح! تم ربطه وتسميعه في الفاتورة، وزادت الكمية في المخزن، وتم الخصم من حساب العميل.");
        },
        deleteReturn(retId) {
            let ret = this.returns.find(r => r.id === retId);
            if (!ret) return;
            if (!confirm(`هل أنت متأكد من حذف المرتجع رقم #${retId} بقيمة ${ret.total.toLocaleString()} ج.م؟\n\n• سيتم إعادة خصم الكميات المسترجعة من المخزن.\n• سيتم استعادة دين العميل.\n• سيتم إعادة الفاتورة لحالتها السابقة.`)) return;

            // 1. Re-deduct returned items from inventory
            (ret.items || []).forEach(line => {
                let item = this.inventory.find(i => i.id === line.item_id);
                if (item) {
                    item.quantity = Math.max(0, (Number(item.quantity) || 0) - (Number(line.quantity) || 0));
                }
            });

            // 2. Restore customer debt
            let cust = this.customers.find(c => c.id === ret.customer_id);
            if (cust) {
                cust.balance = (Number(cust.balance) || 0) + (Number(ret.total) || 0);
            }

            // 3. Remove return record
            this.returns = this.returns.filter(r => r.id !== retId);
            this.saveData();
            alert("تم حذف المرتجع بنجاح وإعادة ضبط المخزون وحساب العميل والفاتورة!");
        },

        exportBackup() {
            const backupData = {
                inventory: this.inventory,
                customers: this.customers,
                invoices: this.invoices,
                payments: this.payments,
                expenses: this.expenses,
                returns: this.returns,
                date: new Date().toISOString()
            };
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData));
            const dlAnchorElem = document.createElement("a");
            dlAnchorElem.setAttribute("href", dataStr);
            dlAnchorElem.setAttribute("download", "نسخة_احتياطية_المحبة_" + new Date().toLocaleDateString("ar-EG").replace(/\//g, "-") + ".json");
            dlAnchorElem.click();
        },
        importBackup(event) {
            const file = event.target.files[0];
            if (!file) return;
            if (!confirm("تحذير خطير: استعادة النسخة الاحتياطية ستمسح كل البيانات الحالية وتستبدلها ببيانات الملف. هل أنت متأكد؟")) return;
            
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    if (data.inventory && data.invoices && data.customers) {
                        localStorage.setItem("almahaba_inventory", JSON.stringify(data.inventory));
                        localStorage.setItem("almahaba_customers", JSON.stringify(data.customers));
                        localStorage.setItem("almahaba_invoices", JSON.stringify(data.invoices));
                        if(data.payments) localStorage.setItem("almahaba_payments", JSON.stringify(data.payments));
                        if(data.expenses) localStorage.setItem("almahaba_expenses", JSON.stringify(data.expenses));
                        if(data.returns) localStorage.setItem("almahaba_returns", JSON.stringify(data.returns));
                        
                        alert("تم استعادة النسخة الاحتياطية بنجاح! سيتم تحديث الصفحة الآن.");
                        window.location.reload();
                    } else {
                        alert("ملف النسخة الاحتياطية غير صالح أو تالف.");
                    }
                } catch (err) {
                    alert("حدث خطأ أثناء قراءة الملف: " + err.message);
                }
            };
            reader.readAsText(file);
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
                        if(i === 0 && row["B"] && row["B"].toString().includes("اسم")) continue;
                        
                        let parseNum = (val) => {
                            if(!val) return 0;
                            let str = val.toString().replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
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
                            quantity: qty,
                            initial_quantity: qty
                        });
                        importedCount++;
                    }
                    
                    if (importedCount > 0) {
                        this.inventory = newInventory;
                        this.saveData();
                        alert("تم استيراد الشيت كما هو بالضبط! إجمالي الأصناف: " + importedCount);
                    } else {
                        alert("لم يتم العثور على بيانات صالحة في الشيت المرفوع.");
                    }
                } catch(err) {
                    console.error(err);
                    alert("حدث خطأ أثناء الاستيراد.");
                } finally {
                    event.target.value = '';
                }
            };
            reader.readAsArrayBuffer(file);
        },
        setOrQuantity(itemId, qty) {
            let q = Math.max(0, parseInt(qty, 10) || 0);
            this.orSettings.customOrderOverrides = {
                ...(this.orSettings.customOrderOverrides || {}),
                [itemId]: q
            };
        },
        resetOrOverrides() {
            this.orSettings.customOrderOverrides = {};
        },
        autoFitOrderToBudget() {
            let budget = Number(this.orSettings.targetChinaBudget) || 3000000;
            if (budget <= 0) budget = 3000000;

            // Target allowed China budget
            let allowedChinaBudget = budget;
            if (this.orSettings.budgetMode === 'landed_total') {
                let logPct = (this.orAnalysis && this.orAnalysis.effectiveLogisticsPct) ? this.orAnalysis.effectiveLogisticsPct : 20;
                allowedChinaBudget = budget / (1 + (logPct / 100));
            }

            // Get processed items from orAnalysis
            let items = (this.orAnalysis && this.orAnalysis.allOrderCandidates) ? [...this.orAnalysis.allOrderCandidates] : [];
            if (!items.length && this.orAnalysis && this.orAnalysis.items) {
                items = [...this.orAnalysis.items];
            }

            if (!items.length) {
                Swal.fire({
                    icon: 'warning',
                    title: 'لا توجد أصناف في المخزن',
                    text: 'تأكد من وجود أصناف مسجلة ولها مبيعات لحساب الاحتياجات.',
                    confirmButtonText: 'حسناً'
                });
                return;
            }

            // Filter items that have sales activity or need ordering
            let candidates = items.filter(i => (i.recommendedQty > 0 || i.netSold > 0 || i.currentQty <= 0));
            if (!candidates.length) candidates = [...items];

            // Re-calculate priority score for knapsack optimization
            candidates.forEach(i => {
                let urgency = (i.status === 'stockout') ? 100 : (i.status === 'critical') ? 80 : (i.status === 'warning') ? 50 : 20;
                let abc = (i.abcClass === 'A') ? 3 : (i.abcClass === 'B') ? 2 : 1;
                let margin = 1 + ((i.profitMarginPct || 20) / 100);
                i._fitPriority = urgency * abc * margin;

                let chinaOverride = this.orSettings.customChinaPriceOverrides ? this.orSettings.customChinaPriceOverrides[i.id] : undefined;
                i._effectiveChinaPrice = (chinaOverride !== undefined && chinaOverride !== null && chinaOverride !== '')
                    ? Math.max(1, Number(chinaOverride))
                    : (i.costPrice || 1);
            });

            // Sort by priority descending (highest priority first)
            candidates.sort((a, b) => b._fitPriority - a._fitPriority);

            let newOverrides = {};
            let currentTotalChina = 0;

            // Pass 1: Give recommended quantity to highest priority items until budget is reached
            for (let item of candidates) {
                let needed = Math.max(0, item.recommendedQty || 0);
                if (needed <= 0 && item.currentQty <= 0) needed = 5; // starter minimum for out of stock
                if (needed <= 0) {
                    newOverrides[item.id] = 0;
                    continue;
                }

                let cost = needed * item._effectiveChinaPrice;
                if (currentTotalChina + cost <= allowedChinaBudget) {
                    newOverrides[item.id] = needed;
                    currentTotalChina += cost;
                } else {
                    // Partial allocation to fill remaining budget
                    let remaining = allowedChinaBudget - currentTotalChina;
                    let partialQty = Math.floor(remaining / item._effectiveChinaPrice);
                    if (partialQty > 0) {
                        newOverrides[item.id] = partialQty;
                        currentTotalChina += partialQty * item._effectiveChinaPrice;
                    } else {
                        newOverrides[item.id] = 0;
                    }
                }
            }

            // Pass 2: If we still have spare budget (e.g. recommended quantities were less than 3M),
            // allocate extra coverage to Class A top sellers
            let remainingBudget = allowedChinaBudget - currentTotalChina;
            if (remainingBudget > (allowedChinaBudget * 0.03)) {
                let classAItems = candidates.filter(i => i.abcClass === 'A' && (newOverrides[i.id] || 0) > 0);
                if (!classAItems.length) classAItems = candidates.slice(0, 5);

                for (let item of classAItems) {
                    if (remainingBudget <= 0) break;
                    let maxExtra = Math.max(5, Math.ceil((item.recommendedQty || 5) * 0.5));
                    let affordable = Math.floor(remainingBudget / item._effectiveChinaPrice);
                    let extraUnits = Math.min(affordable, maxExtra);
                    if (extraUnits > 0) {
                        newOverrides[item.id] = (newOverrides[item.id] || 0) + extraUnits;
                        let extraCost = extraUnits * item._effectiveChinaPrice;
                        currentTotalChina += extraCost;
                        remainingBudget -= extraCost;
                    }
                }
            }

            this.orSettings.customOrderOverrides = newOverrides;

            let downAmt = (this.orSettings.downPaymentType === 'amount')
                ? this.orSettings.downPaymentAmount 
                : Math.round(currentTotalChina * (this.orSettings.downPaymentPct / 100));

            Swal.fire({
                icon: 'success',
                title: 'تم توفيق الكميات بنجاح!',
                html: `
                    <div class="text-right text-xs md:text-sm space-y-2">
                        <p>تم ضبط وتوزيع كميات الطلبية بذكاء وفقاً لأولويات البيع والنواقص:</p>
                        <div class="bg-indigo-50 p-2.5 rounded-lg border border-indigo-200">
                            <div>🎯 <b>الميزانية المستهدفة:</b> ${budget.toLocaleString()} ج.م</div>
                            <div>🇨🇳 <b>إجمالي فاتورة الصين بعد التوزيع:</b> <span class="text-emerald-700 font-bold">${Math.round(currentTotalChina).toLocaleString()} ج.م</span></div>
                            <div>💵 <b>مقدم الصين:</b> ${downAmt.toLocaleString()} ج.م</div>
                        </div>
                        <p class="text-gray-500">تم إعطاء الأولوية للنواقص العاجلة وأصناف الفئة (A) الأكثر مبيعاً لمنع تجاوز الميزانية.</p>
                    </div>
                `,
                confirmButtonText: 'ممتاز، راجع الجدول'
            });
        },
        setChinaPrice(itemId, price) {
            let p = Math.max(0, parseFloat(price) || 0);
            this.orSettings.customChinaPriceOverrides = {
                ...(this.orSettings.customChinaPriceOverrides || {}),
                [itemId]: p
            };
        },
        resetChinaPrices() {
            this.orSettings.customChinaPriceOverrides = {};
        },
        syncOrCashWithActual() {
            let cash = 50000;
            if (this.financialStatementsData && this.financialStatementsData.cashAtEnd !== undefined) {
                let actualCash = Number(this.financialStatementsData.cashAtEnd) || 0;
                if (actualCash > 0) cash = actualCash;
            }
            this.orSettings.availableCash = cash;
        },
        printPurchaseOrder() {
            let el = document.getElementById("purchase-order-print-header");
            if (el) el.style.display = "block";
            window.print();
            setTimeout(() => { if (el) el.style.display = "none"; }, 1500);
        },
        downloadPurchaseOrderPDF(event) {
            let el = document.getElementById("purchase-order-print-header");
            if (el) el.style.display = "block";
            let suffix = this.orSettings.carModelFilter ? "_" + this.orSettings.carModelFilter.replace(/\s+/g, "_") : "_شامل";
            this.generateDynamicPDF("purchase-order-content", "امر_شراء_المحبة_المقترح_الذكي" + suffix, event, () => {
                if (el) el.style.display = "none";
            });
        },
        printActiveOrTab() {
            switch (this.activeOrSubTab) {
                case 'executive_brief': return this.printExecutiveBrief();
                case 'purchase_plan': return this.printPurchaseOrder();
                case 'reorder_radar': return this.printReorderRadar();
                case 'pareto_abc': return this.printParetoAbc();
                case 'cash_bridge': return this.printCashBridge();
                case 'balance_plan': return this.printBalancePlan();
                default: window.print();
            }
        },
        downloadActiveOrTabPDF(event) {
            switch (this.activeOrSubTab) {
                case 'executive_brief': return this.downloadExecutiveBriefPDF(event);
                case 'purchase_plan': return this.downloadPurchaseOrderPDF(event);
                case 'reorder_radar': return this.downloadReorderRadarPDF(event);
                case 'pareto_abc': return this.downloadParetoAbcPDF(event);
                case 'cash_bridge': return this.downloadCashBridgePDF(event);
                case 'balance_plan': return this.downloadBalancePlanPDF(event);
                default: return this.downloadPurchaseOrderPDF(event);
            }
        },
        printExecutiveBrief() {
            let el = document.getElementById("executive-brief-print-header");
            if (el) el.style.display = "block";
            window.print();
            setTimeout(() => { if (el) el.style.display = "none"; }, 1500);
        },
        downloadExecutiveBriefPDF(event) {
            let el = document.getElementById("executive-brief-print-header");
            if (el) el.style.display = "block";
            this.generateDynamicPDF("executive-brief-content", "مذكرة_قرار_استيراد_الشركاء_المحبة", event, () => {
                if (el) el.style.display = "none";
            });
        },
        printReorderRadar() {
            let el = document.getElementById("reorder-radar-print-header");
            if (el) el.style.display = "block";
            window.print();
            setTimeout(() => { if (el) el.style.display = "none"; }, 1500);
        },
        downloadReorderRadarPDF(event) {
            let el = document.getElementById("reorder-radar-print-header");
            if (el) el.style.display = "block";
            this.generateDynamicPDF("reorder-radar-content", "تقرير_رادار_نقاط_الطلب_والنفاذ", event, () => {
                if (el) el.style.display = "none";
            });
        },
        printParetoAbc() {
            let el = document.getElementById("pareto-abc-print-header");
            if (el) el.style.display = "block";
            window.print();
            setTimeout(() => { if (el) el.style.display = "none"; }, 1500);
        },
        downloadParetoAbcPDF(event) {
            let el = document.getElementById("pareto-abc-print-header");
            if (el) el.style.display = "block";
            this.generateDynamicPDF("pareto-abc-content", "تقرير_تصنيف_باريتو_ABC_للمخزون", event, () => {
                if (el) el.style.display = "none";
            });
        },
        printCashBridge() {
            let el = document.getElementById("cash-bridge-print-header");
            if (el) el.style.display = "block";
            window.print();
            setTimeout(() => { if (el) el.style.display = "none"; }, 1500);
        },
        downloadCashBridgePDF(event) {
            let el = document.getElementById("cash-bridge-print-header");
            if (el) el.style.display = "block";
            this.generateDynamicPDF("cash-bridge-content", "تقرير_جسر_السيولة_وتحصيلات_الدفعات", event, () => {
                if (el) el.style.display = "none";
            });
        },
        printBalancePlan() {
            let el = document.getElementById("balance-plan-print-header");
            if (el) el.style.display = "block";
            window.print();
            setTimeout(() => { if (el) el.style.display = "none"; }, 1500);
        },
        downloadBalancePlanPDF(event) {
            let el = document.getElementById("balance-plan-print-header");
            if (el) el.style.display = "block";
            this.generateDynamicPDF("balance-plan-content", "تقرير_خطة_التوازن_المالي_وتوليد_السيولة", event, () => {
                if (el) el.style.display = "none";
            });
        },
        applyOrderPhase(phase) {
            this.orSettings.selectedPhaseFilter = phase;
            this.activeOrSubTab = 'purchase_plan';
        }
    },
    mounted() {
        // Auto reconciliation & self-healing on startup
        const totalSold = this.invoices.reduce((acc, inv) => {
            return acc + (inv.items ? inv.items.reduce((sum, line) => sum + (Number(line.quantity) || 0), 0) : 0);
        }, 0);
        const currentInvSum = this.inventory.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
        
        // If invoices exist with sold items, but current inventory sum equals the seed 10115.5:
        if (totalSold > 0 && Math.abs(currentInvSum - 10115.5) < 1) {
            console.log("Self-healing: Auto-reconciling inventory with invoices...");
            this.reconcileInventoryWithInvoices(false);
        }

        // Reconcile customer balances with transactions
        if (this.customers && this.customers.length > 0 && this.invoices && this.invoices.length > 0) {
            // Auto-restore any Vodafone Cash fee deductions if present
            if (this.payments && this.payments.length > 0) {
                let restoredPayments = false;
                this.payments.forEach(p => {
                    if (p.fee || p.gross_amount !== undefined || p.fee_deducted) {
                        p.amount = p.gross_amount !== undefined ? Number(p.gross_amount) : (Number(p.amount) + (Number(p.fee) || 0));
                        delete p.fee;
                        delete p.gross_amount;
                        delete p.fee_deducted;
                        if (p.description && p.description.includes('عمولة سحب')) {
                            p.description = p.description.replace(/ - عمولة سحب: \d+(\.\d+)? ج\.م \(المحول \d+(\.\d+)? ج\.م\)/g, '')
                                                         .replace(/ \(المحول: \d+(\.\d+)? ج - عمولة سحب: \d+(\.\d+)? ج\)/g, '')
                                                         .replace(/عمولة سحب: \d+(\.\d+)? ج\.م \(المحول \d+(\.\d+)? ج\.م\)/g, '')
                                                         .trim();
                        }
                        restoredPayments = true;
                    }
                });
                if (restoredPayments) {
                    this.saveData();
                }
            }
            this.reconcileCustomerBalances(false);
        }

        // Auto-link any existing returns to their matching customer invoices
        if (this.returns && this.returns.length > 0 && this.invoices && this.invoices.length > 0) {
            let updatedReturns = false;
            this.returns.forEach(ret => {
                if (!ret.invoice_id) {
                    let custInvs = this.invoices.filter(i => i.customer_id === ret.customer_id);
                    if (custInvs.length === 1) {
                        ret.invoice_id = custInvs[0].id;
                        updatedReturns = true;
                    } else if (custInvs.length > 1) {
                        let retItemIds = new Set((ret.items || []).map(l => l.item_id));
                        let matched = custInvs.find(inv => (inv.items || []).some(l => retItemIds.has(l.item_id)));
                        if (matched) {
                            ret.invoice_id = matched.id;
                            updatedReturns = true;
                        }
                    }
                }
            });
            if (updatedReturns) {
                this.saveData();
                console.log("Auto-linked existing returns to customer invoices.");
            }
        }
    }
}).mount("#app");











































