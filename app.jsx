const { useState, useEffect, useMemo } = React;

// Helper to look up price from POS_MENU or fallback
const findMenuItem = (name, fallbackPrice = 12.0, category = 'General', type = 'Beverage') => {
  const menu = window.POS_MENU || [];
  const lower = name.toLowerCase();
  const match = menu.find(m => m.name.toLowerCase() === lower) ||
                menu.find(m => m.name.toLowerCase().includes(lower) || lower.includes(m.name.toLowerCase()));
  if (match) return { ...match };
  return { id: `custom-${lower.replace(/[^a-z0-9]/g, '-')}`, name, price: fallbackPrice, category, type };
};

// Group (15ml) and (30ml) spirit items into single consolidated products
const groupPourItems = (items) => {
  const map = new Map();
  items.forEach(item => {
    const m = item.name.match(/^(.*?)\s*\((15ml|30ml)\)\s*$/i);
    if (m) {
      const baseName = m[1].trim();
      const pour = m[2].toLowerCase();
      if (!map.has(baseName)) {
        map.set(baseName, { id: `grp-${baseName}`, baseName, category: item.category, pour15: null, pour30: null, single: null });
      }
      const entry = map.get(baseName);
      if (pour === '15ml') entry.pour15 = item;
      else entry.pour30 = item;
    } else {
      map.set(item.name, { id: item.id, baseName: item.name, category: item.category, pour15: null, pour30: null, single: item });
    }
  });
  return Array.from(map.values());
};

// Lookup a specific spirit pair by keyword
const findSpiritPair = (keyword, displayName, fallback15 = 9.0, fallback30 = 11.5) => {
  const menu = window.POS_MENU || [];
  const kw = keyword.toLowerCase();
  const p15 = menu.find(m => m.name.toLowerCase().includes(kw) && m.name.toLowerCase().includes('15ml'));
  const p30 = menu.find(m => m.name.toLowerCase().includes(kw) && m.name.toLowerCase().includes('30ml'));
  return {
    id: `fast-${kw.replace(/[^a-z0-9]/g, '-')}`,
    baseName: displayName,
    category: 'Spirits',
    pour15: p15 || { id: `${kw}-15`, name: `${displayName} (15ml)`, price: fallback15, category: 'Spirits' },
    pour30: p30 || { id: `${kw}-30`, name: `${displayName} (30ml)`, price: fallback30, category: 'Spirits' },
  };
};

// Persistent Top Quick-Access Beer / Tap / Bottle / QRT Grid (Grouped Colour Themes)
const TOP_BEER_ROW1 = [
  { name: 'Speights Mid Ale', price: 10.0, bg: 'bg-[#1e3a8a] text-white' },
  { name: 'Summit Ultra', price: 10.5, bg: 'bg-[#0284c7] text-white' },
  { name: 'Steinlager Classic', price: 11.0, bg: 'bg-[#15803d] text-white' },
  { name: 'Guinness', price: 13.0, bg: 'bg-[#7f1d1d] text-white' },
  { name: 'Panhead Super. APA', price: 13.0, bg: 'bg-[#312e81] text-white' },
  { name: 'Panhead Sandman', price: 13.0, bg: 'bg-[#312e81] text-white' },
  { name: 'Panhead Pickup IPA', price: 13.0, bg: 'bg-[#312e81] text-white' },
  { name: 'Pink Gin TAP', price: 12.5, bg: 'bg-[#db2777] text-white' },
];

const TOP_BEER_ROW2 = [
  { name: 'Speights Gold', price: 10.5, bg: 'bg-[#ea580c] text-white' },
  { name: "Mac's Gold", price: 11.0, bg: 'bg-[#d97706] text-white' },
  { name: 'Steinlager Ultra', price: 11.0, bg: 'bg-[#16a34a] text-white' },
  { name: 'Stella Artois', price: 12.0, bg: 'bg-[#0369a1] text-white' },
  { name: 'Ginger Giant', price: 12.0, bg: 'bg-[#c2410c] text-white' },
  { name: "Emerson's Pilsner", price: 12.5, bg: 'bg-[#1d4ed8] text-white' },
  { name: "Mac's Cloudy Apple Cider", price: 11.5, bg: 'bg-[#475569] text-white' },
  { name: 'Kirin Hyoketsu', price: 12.0, bg: 'bg-[#047857] text-white' },
];

const TOP_BEER_ROW3_BTL = [
  { name: 'Corona', price: 11.0, bg: 'bg-[#ca8a04] text-slate-950' },
  { name: 'Steinlager Classic BTL', price: 10.5, bg: 'bg-[#16a34a] text-white' },
  { name: 'Steinlager Pure BTL', price: 11.0, bg: 'bg-[#15803d] text-white' },
  { name: 'Steinlager Manuka BTL', price: 11.5, bg: 'bg-[#eab308] text-slate-950' },
];

const TOP_BEER_ROW3_QRT = [
  { name: 'Speights QRT', price: 16.0, bg: 'bg-[#ea580c] text-white' },
  { name: 'DB Draught QRT', price: 16.0, bg: 'bg-[#9a3412] text-white' },
];

const TOP_BEER_ROW4_BTL = [
  { name: 'Corona 0%', price: 9.5, bg: 'bg-[#fde047] text-slate-950' },
  { name: 'Summit 0%', price: 9.5, bg: 'bg-[#fef08a] text-slate-950' },
  { name: 'Steinlager 0%', price: 9.5, bg: 'bg-[#4d7c0f] text-white' },
  { name: 'Steinlager 2.5%', price: 10.0, bg: 'bg-[#22c55e] text-slate-950' },
  { name: 'Speights Old Dark', price: 10.5, bg: 'bg-[#78716c] text-white' },
];

const TOP_BEER_ROW4_QRT = [
  { name: 'Summit Ultra QRT', price: 16.5, bg: 'bg-[#0284c7] text-white' },
  { name: 'Export Gold QRT', price: 16.0, bg: 'bg-[#b45309] text-white' },
];

// Wine Columns (Sparkling & White Wine)
const WHITE_WINE_COLS = [
  {
    title: 'Sparkling',
    items: [
      { name: 'Lindauer Fraise', price: 12.0, bg: 'bg-[#f5d0fe] text-slate-900' },
      { name: 'Lindauer Sauv Blanc', price: 12.0, bg: 'bg-[#f5d0fe] text-slate-900' },
      { name: 'Lindauer Brut Cuvee', price: 12.0, bg: 'bg-[#f5d0fe] text-slate-900' },
      { name: 'Lindauer Prosecco', price: 12.5, bg: 'bg-[#e9d5ff] text-slate-900' },
      { name: 'Moet Chandon Imperial Brut NV', price: 145.0, bg: 'bg-[#d8b4fe] text-slate-900' },
      { name: 'Daniel Le Brun', price: 16.0, bg: 'bg-[#e9d5ff] text-slate-900' },
    ],
  },
  {
    title: 'Sauvignon',
    items: [
      { name: 'House Sav Kopiko Bay', price: 11.0, bg: 'bg-[#86efac] text-slate-900' },
      { name: 'Wither Hills Early Light Sav 9.5%', price: 12.5, bg: 'bg-[#a7f3d0] text-slate-900' },
      { name: 'Wither Hills Sav', price: 13.0, bg: 'bg-[#86efac] text-slate-900' },
      { name: 'The Ned Sav', price: 13.5, bg: 'bg-[#6ee7b7] text-slate-900' },
      { name: 'Roaring Meg Sauv Blanc', price: 14.5, bg: 'bg-[#86efac] text-slate-900' },
    ],
  },
  {
    title: 'Pinot Gris',
    items: [
      { name: 'House Pinot Gris Kopiko Bay', price: 11.0, bg: 'bg-[#7dd3fc] text-slate-900' },
      { name: 'Wither Hills Early Light PG 9.5%', price: 12.5, bg: 'bg-[#93c5fd] text-slate-900' },
      { name: 'Wither Hills Pinot Gris', price: 13.0, bg: 'bg-[#bae6fd] text-slate-900' },
      { name: 'The Ned Pinot Gris', price: 13.5, bg: 'bg-[#93c5fd] text-slate-900' },
      { name: 'Roaring Meg Pinot Gris', price: 14.5, bg: 'bg-[#7dd3fc] text-slate-900' },
    ],
  },
  {
    title: 'Chardonnay',
    items: [
      { name: 'House Chard Kopiko Bay', price: 11.0, bg: 'bg-[#fde047] text-slate-900' },
      { name: 'The Ned Chard', price: 13.5, bg: 'bg-[#fef08a] text-slate-900' },
      { name: 'Huntaway Reserve Chard', price: 14.5, bg: 'bg-[#fde68a] text-slate-900' },
    ],
  },
  {
    title: 'Rose / Riesl',
    items: [
      { name: 'Wither Hills Rose', price: 13.0, bg: 'bg-[#f9a8d4] text-slate-900' },
      { name: 'The Ned Pinot Rose', price: 13.5, bg: 'bg-[#fbcfe8] text-slate-900' },
      { name: 'Wither Hills Riesling', price: 13.0, bg: 'bg-[#bfdbfe] text-slate-900' },
      { name: 'Roaring Meg Riesling', price: 14.5, bg: 'bg-[#93c5fd] text-slate-900' },
    ],
  },
];

// Initial Floorplan Tables (matching Coasters Tavern photos)
const INITIAL_TABLES = [
  { id: '5', label: '5', covers: 0, total: 188.20, x: 12, y: 2, w: 8, h: 11 },
  { id: '6', label: '6', covers: 0, total: 109.50, x: 20.5, y: 2, w: 8, h: 11 },
  { id: '7', label: '7', covers: 0, total: 51.80, x: 29, y: 2, w: 8, h: 11 },
  { id: '8', label: '8', covers: 0, total: 15.30, x: 37.5, y: 2, w: 8, h: 11 },
  { id: '31', label: '31', covers: 0, total: 0, x: 52, y: 4, w: 8, h: 9 },
  { id: '33', label: '33', covers: 0, total: 0, x: 82, y: 7, w: 5.5, h: 18 },
  { id: '4', label: '4', covers: 0, total: 0, x: 12, y: 17, w: 7, h: 11 },
  { id: '13', label: '13', covers: 0, total: 0, x: 21, y: 21, w: 6, h: 16 },
  { id: '14', label: '14', covers: 0, total: 0, x: 29, y: 18, w: 6, h: 16 },
  { id: '2', label: '2', covers: 0, total: 54.30, x: 40, y: 17, w: 5, h: 11 },
  { id: '30', label: '30', covers: 0, total: 0, x: 50, y: 12, w: 6, h: 17 },
  { id: '32', label: '32', covers: 0, total: 0, x: 58, y: 19, w: 6, h: 13 },
  { id: '3', label: '3', covers: 0, total: 0, x: 12, y: 29, w: 7, h: 11 },
  { id: '12', label: '12', covers: 0, total: 0, x: 21, y: 43, w: 7, h: 10, rotate: true },
  { id: '15', label: '15', covers: 0, total: 0, x: 30, y: 41, w: 7, h: 10, rotate: true },
  { id: '9', label: '9', covers: 0, total: 104.70, x: 40, y: 40, w: 7, h: 11 },
  { id: '10', label: '10', covers: 0, total: 40.00, x: 40, y: 52, w: 7, h: 11 },
  { id: '18', label: '18', covers: 0, total: 0, x: 49, y: 38, w: 6, h: 18 },
  { id: '19', label: '19', covers: 0, total: 0, x: 57, y: 39, w: 5, h: 14 },
  { id: '17', label: '17', covers: 0, total: 0, x: 49, y: 57, w: 6, h: 18 },
  { id: '20', label: '20', covers: 0, total: 0, x: 57, y: 63, w: 6, h: 7 },
  { id: '21', label: '21', covers: 0, total: 0, x: 63.5, y: 63, w: 6, h: 7 },
  { id: '22', label: '22', covers: 0, total: 0, x: 72, y: 50, w: 6, h: 17 },
  { id: '23', label: '23', covers: 0, total: 0, x: 78.5, y: 50, w: 6, h: 17 },
  { id: '25', label: '25', covers: 0, total: 0, x: 85, y: 39, w: 6, h: 19 },
  { id: '24', label: '24', covers: 0, total: 26.55, note: 'coles', x: 84.5, y: 59, w: 6, h: 18 },
  { id: '11', label: '11', covers: 0, total: 0, note: 'MEAT', active: true, x: 22, y: 60, w: 9, h: 8 },
  { id: '16', label: '16', covers: 0, total: 0, note: 'MEAT', active: true, x: 32, y: 60, w: 9, h: 8 },
  { id: '40', label: '40', covers: 0, total: 0, x: 12, y: 63, w: 8, h: 8 },
  { id: '1', label: '1', covers: 0, total: 0, x: 12, y: 72, w: 8, h: 8 },
  { id: '50', label: '50', covers: 0, total: 40.29, note: 'CARMAR', x: 12, y: 84, w: 7.5, h: 8 },
  { id: '51', label: '51', covers: 0, total: 34.00, x: 20, y: 84, w: 7.5, h: 8 },
  { id: '52', label: '52', covers: 0, total: 0, x: 28, y: 84, w: 7.5, h: 8 },
  { id: '53', label: '53', covers: 2, total: 40.50, x: 36, y: 84, w: 7.5, h: 8 },
  { id: '55', label: '55', covers: 0, total: 0, x: 44, y: 84, w: 7.5, h: 8 },
  { id: '56', label: '56', covers: 0, total: 50.00, note: 'JAMBA', x: 52, y: 84, w: 7.5, h: 8 },
  { id: '57', label: '57', covers: 0, total: 46.70, note: 'AL', x: 60, y: 84, w: 7.5, h: 8 },
  { id: '58', label: '58', covers: 0, total: 0, x: 68, y: 84, w: 7.5, h: 8 },
  { id: '26', label: '26', covers: 0, total: 15.30, x: 76, y: 84, w: 8, h: 8 },
];

const LAYOUT_OPTIONS = [
  { id: 'classic', label: '1: Classic Tevalis' },
  { id: 'left-receipt', label: '2: Left Receipt' },
  { id: 'split-speed', label: '3: Split Bar/Menu' },
  { id: 'bar-express', label: '4: Bar Express' },
  { id: 'thumb-zone', label: '5: Thumb Zone' },
  { id: 'speed-rail', label: '6: Speed Rail' },
  { id: 'nightclub', label: '7: Nightclub' },
  { id: 'nightclub2', label: '8: Nightclub 2' },
];

const BEVERAGE_CATEGORIES = [
  'FAST BAR',
  'Sparkling & White Wine',
  'Red Wine',
  'Spirits',
  "Cocktails & RTD's",
  'Non Alcoholic',
  'Coffee',
];

const App = () => {
  const [time, setTime] = useState(new Date());
  const [layoutMode, setLayoutMode] = useState('classic');
  const [mainMode, setMainMode] = useState('Beverage');
  const [subTab, setSubTab] = useState('Sparkling & White Wine');
  const [spiritCat, setSpiritCat] = useState('Gin');
  const [selectedTable, setSelectedTable] = useState('Standard');
  const [covers, setCovers] = useState(0);
  const [orderLines, setOrderLines] = useState([]);
  const [selectedLineId, setSelectedLineId] = useState(null);
  const [numpadVal, setNumpadVal] = useState('');
  const [enterQtyMode, setEnterQtyMode] = useState(false);
  const [showFloorplan, setShowFloorplan] = useState(false);
  const [floorplanFilter, setFloorplanFilter] = useState('Tables');
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null);
  const [pourModal, setPourModal] = useState(null); // { baseName, pour15, pour30 }
  const [openItemName, setOpenItemName] = useState('');
  const [openItemPrice, setOpenItemPrice] = useState('');
  const [commentText, setCommentText] = useState('');
  const [memberName, setMemberName] = useState('');
  const [discountPct, setDiscountPct] = useState(0);

  const POS_MENU = window.POS_MENU || [];

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const selectLayout = (id) => {
    setLayoutMode(id);
    const opt = LAYOUT_OPTIONS.find(l => l.id === id);
    if (id === 'nightclub' || id === 'nightclub2') {
      setMainMode('Beverage');
      setSubTab('FAST BAR');
    }
    showToast(`View: ${opt ? opt.label : id}`);
  };

  const cycleLayout = () => {
    const idx = LAYOUT_OPTIONS.findIndex(l => l.id === layoutMode);
    const next = LAYOUT_OPTIONS[(idx + 1) % LAYOUT_OPTIONS.length];
    selectLayout(next.id);
  };

  const switchMainMode = (mode) => {
    setMainMode(mode);
    if (mode === 'Beverage') setSubTab((layoutMode === 'nightclub' || layoutMode === 'nightclub2') ? 'FAST BAR' : 'Sparkling & White Wine');
    else if (mode === 'Lunch') setSubTab('Lunch');
    else if (mode === 'Dinner') setSubTab('Starters');
  };

  const addItem = (name, fallbackPrice, category = 'General', type = 'Beverage') => {
    const item = findMenuItem(name, fallbackPrice, category, type);
    const qty = enterQtyMode && parseInt(numpadVal, 10) > 0 ? parseInt(numpadVal, 10) : 1;
    if (enterQtyMode) {
      setEnterQtyMode(false);
      setNumpadVal('');
    }
    setOrderLines(prev => {
      const existing = prev.find(l => l.name === item.name && !l.comment);
      if (existing) {
        const updated = prev.map(l => l.id === existing.id ? { ...l, qty: l.qty + qty } : l);
        setSelectedLineId(existing.id);
        return updated;
      }
      const newId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
      setSelectedLineId(newId);
      return [...prev, { id: newId, name: item.name, price: item.price, qty, course: 1, comment: '' }];
    });
  };

  const handleSpiritClick = (groupedSpirit) => {
    if (groupedSpirit.pour15 || groupedSpirit.pour30) {
      setPourModal(groupedSpirit);
    } else if (groupedSpirit.single) {
      addItem(groupedSpirit.single.name, groupedSpirit.single.price, groupedSpirit.category, 'Beverage');
    }
  };

  const removeSelectedLine = () => {
    if (!selectedLineId && orderLines.length > 0) {
      const last = orderLines[orderLines.length - 1];
      setOrderLines(prev => prev.slice(0, -1));
      setSelectedLineId(orderLines.length > 1 ? orderLines[orderLines.length - 2].id : null);
      showToast(`Removed ${last.name}`);
      return;
    }
    if (selectedLineId) {
      setOrderLines(prev => prev.filter(l => l.id !== selectedLineId));
      setSelectedLineId(null);
    }
  };

  const handleNumpad = (key) => {
    if (key === 'C') {
      setNumpadVal('');
      setEnterQtyMode(false);
    } else {
      setNumpadVal(prev => (prev.length < 8 ? prev + key : prev));
    }
  };

  const subtotal = orderLines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const discountAmt = subtotal * (discountPct / 100);
  const total = Math.max(0, subtotal - discountAmt);

  const finaliseSale = (method, amountGiven = null) => {
    if (orderLines.length === 0) {
      showToast('No items in order');
      return;
    }
    const change = amountGiven !== null ? amountGiven - total : 0;
    if (amountGiven !== null && change < 0) {
      showToast(`Short by $${Math.abs(change).toFixed(2)}`);
      return;
    }
    const msg = amountGiven !== null
      ? `${method} $${amountGiven.toFixed(2)} | Change: $${change.toFixed(2)}`
      : `${method} Finalised: $${total.toFixed(2)}`;
    showToast(msg);
    setOrderLines([]);
    setSelectedLineId(null);
    setDiscountPct(0);
    setNumpadVal('');
  };

  const dayStr = time.toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' });
  const hh = time.getHours().toString().padStart(2, '0');
  const mm = time.getMinutes().toString().padStart(2, '0');
  const blink = time.getSeconds() % 2 === 0;

  // Consolidated Spirits (15ml + 30ml merged into 1 button)
  const groupedSpiritItems = useMemo(() => {
    const map = {
      'Rum / Aperitif / Brandy': ['Rum', 'Aperitif', 'Brandy/Cognac'],
      'Bourbon': ['Bourbon'],
      'Gin': ['Gin'],
      'Scotch / Whisky': ['Scotch', 'Whiskey'],
      'Tequila / Vodka': ['Tequila', 'Vodka'],
      'Liqueur / Other': ['Other Spirits / Liquers'],
      'FAST': ['Gin', 'Vodka', 'Rum', 'Bourbon', 'Scotch'],
    };
    const cats = map[spiritCat] || ['Gin'];
    return groupPourItems(POS_MENU.filter(i => cats.includes(i.category))).slice(0, 24);
  }, [spiritCat, POS_MENU]);

  // Fast Bar House Spirits (15ml / 30ml popup)
  const fastBarSpirits = useMemo(() => [
    findSpiritPair('jim beam white', 'Jim Beam', 9.0, 11.0),
    findSpiritPair('jack daniels old', 'Jack Daniels', 9.5, 12.0),
    findSpiritPair('gordons london dry', 'Gordons Dry Gin', 9.0, 11.0),
    findSpiritPair('coruba', 'Coruba Dark Rum', 9.0, 11.0),
    findSpiritPair('grant', 'Grants Whiskey', 9.0, 11.0),
    findSpiritPair('smirnoff red', 'Smirnoff Red Vodka', 9.0, 11.0),
  ], [POS_MENU]);

  // Non-Alcoholic unique base drinks for Fast Bar & Non-Alc page
  const fastBarNonAlc = useMemo(() => [
    ['Coca-Cola Classic', 4.6], ['Coca-Cola No Sugar', 4.6], ['Lemonade', 4.6], ['Sprite Zero', 5.7],
    ['L&P', 4.6], ['Ginger Ale', 4.6], ['Ginger Beer (330ml)', 5.7], ['Indian Tonic Water', 4.6],
    ['Soda Water', 0.0], ['Lemon, Lime & Bitters', 5.1], ['Apple Juice', 5.7], ['Orange Juice', 5.7],
    ['Pineapple Juice', 5.7], ['Cranberry Juice', 5.7], ['Redbull Can (200ml)', 6.7], ['Water', 0.0],
  ], []);

  const nonAlcItems = useMemo(() => POS_MENU.filter(i => i.category === 'Non Alcoholic'), [POS_MENU]);
  const steakItems = useMemo(() => POS_MENU.filter(i => i.category === 'Steaks'), [POS_MENU]);
  const sideItems = useMemo(() => POS_MENU.filter(i => i.category === 'Sides'), [POS_MENU]);
  const dessertItems = useMemo(() => POS_MENU.filter(i => i.category === 'Desserts'), [POS_MENU]);

  const isPastel = layoutMode === 'nightclub2';
  const pc = (normalCls, pastelCls) => (isPastel ? pastelCls : normalCls);

  // Bold auto-fit button styling
  const btnBase = 'rounded border border-slate-500/70 shadow-sm font-extrabold leading-[1.08] flex items-center justify-center text-center px-1 py-0.5 active:scale-95 transition-transform select-none cursor-pointer overflow-hidden break-words text-[clamp(8.5px,0.68vw,12px)]';

  // --- Shared Modular Sections ---
  const renderModeAndFunctions = (beverageOnly = false) => (
    <div
      className="grid gap-1 h-[clamp(28px,4.1vh,44px)] shrink-0"
      style={{ gridTemplateColumns: beverageOnly ? 'repeat(13, minmax(0, 1fr))' : 'repeat(14, minmax(0, 1fr))' }}
    >
      {beverageOnly ? (
        <>
          <button onClick={() => switchMainMode('Dinner')} className={`${btnBase} text-[clamp(10px,0.8vw,13px)] whitespace-nowrap ${mainMode !== 'Beverage' ? pc('bg-[#ea580c] text-white ring-2 ring-amber-300', 'bg-[#fed7aa] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#9a3412] text-white hover:bg-orange-700', 'bg-[#ffedd5] text-slate-900 hover:bg-[#fed7aa]')}`}>Food</button>
          <button onClick={() => switchMainMode('Beverage')} className={`${btnBase} text-[clamp(10px,0.8vw,13px)] whitespace-nowrap ${mainMode === 'Beverage' ? pc('bg-[#1d4ed8] text-white ring-2 ring-sky-300', 'bg-[#bae6fd] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#1e3a8a] text-white hover:bg-blue-800', 'bg-[#c7d2fe] text-slate-900 hover:bg-[#bae6fd]')}`}>Beverage</button>
          <div className={`rounded border font-extrabold flex items-center justify-center text-center px-1 text-[clamp(9px,0.7vw,12px)] tracking-wider whitespace-nowrap ${pc('bg-purple-900/90 border-purple-400 text-purple-100', 'bg-[#f5d0fe] border-pink-300 text-slate-900')}`}>NIGHTCLUB</div>
        </>
      ) : (
        <>
          <button onClick={() => switchMainMode('Dinner')} className={`${btnBase} text-[clamp(10px,0.8vw,14px)] whitespace-nowrap ${mainMode !== 'Beverage' ? pc('bg-[#ea580c] text-white ring-2 ring-amber-300', 'bg-[#fed7aa] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#9a3412] text-white hover:bg-orange-700', 'bg-[#ffedd5] text-slate-900 hover:bg-[#fed7aa]')}`}>Food</button>
          <button onClick={() => switchMainMode('Lunch')} className={`${btnBase} text-[clamp(10px,0.8vw,14px)] whitespace-nowrap ${mainMode === 'Lunch' ? pc('bg-[#1d4ed8] text-white ring-2 ring-sky-300', 'bg-[#bae6fd] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#334155] text-slate-200 hover:bg-slate-600', 'bg-[#e2e8f0] text-slate-900')}`}>Lunch</button>
          <button onClick={() => switchMainMode('Dinner')} className={`${btnBase} text-[clamp(10px,0.8vw,14px)] whitespace-nowrap ${mainMode === 'Dinner' ? pc('bg-[#1d4ed8] text-white ring-2 ring-sky-300', 'bg-[#bae6fd] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#1e3a8a] text-white hover:bg-blue-800', 'bg-[#c7d2fe] text-slate-900')}`}>Dinner</button>
          <button onClick={() => switchMainMode('Beverage')} className={`${btnBase} text-[clamp(10px,0.8vw,14px)] whitespace-nowrap ${mainMode === 'Beverage' ? pc('bg-[#1d4ed8] text-white ring-2 ring-sky-300', 'bg-[#bae6fd] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#1e3a8a] text-white hover:bg-blue-800', 'bg-[#c7d2fe] text-slate-900')}`}>Beverage</button>
        </>
      )}

      <button onClick={() => showToast('Chit #104 Assigned')} className={`${btnBase} ${pc('bg-[#b91c1c] text-white', 'bg-[#fecdd3] text-slate-900')}`}>Chit Number</button>
      <button onClick={() => showToast('Transaction Add')} className={`${btnBase} ${pc('bg-[#ea580c] text-white', 'bg-[#fed7aa] text-slate-900')}`}>Transaction Add</button>
      <button onClick={() => { setEnterQtyMode(!enterQtyMode); showToast(enterQtyMode ? 'Qty Mode Off' : 'Type Qty on Numpad then Tap Item'); }} className={`${btnBase} ${enterQtyMode ? 'bg-sky-300 text-slate-950 ring-2 ring-white' : pc('bg-[#0284c7] text-white', 'bg-[#bae6fd] text-slate-900')}`}>Enter Quantity</button>
      <button onClick={() => setModal({ type: 'discount' })} className={`${btnBase} ${pc('bg-[#d97706] text-white', 'bg-[#fef08a] text-slate-900')}`}>Discount</button>
      <button onClick={() => setModal({ type: 'comment' })} className={`${btnBase} ${pc('bg-[#dc2626] text-white', 'bg-[#fbcfe8] text-slate-900')}`}>ADD Comment</button>
      <button onClick={() => { if (orderLines.length) { const last = orderLines[orderLines.length - 1]; addItem(last.name, last.price); } }} className={`${btnBase} ${pc('bg-[#0d9488] text-white', 'bg-[#a7f3d0] text-slate-900')}`}>Repeat Order</button>
      <button onClick={() => showToast(`Printing Bill ($${total.toFixed(2)})`)} className={`${btnBase} ${pc('bg-[#3b82f6] text-slate-950', 'bg-[#bfdbfe] text-slate-900')}`}>Print Bill</button>
      <button onClick={() => showToast('Printing Last Receipt')} className={`${btnBase} ${pc('bg-[#115e59] text-white', 'bg-[#99f6e4] text-slate-900')}`}>Print Receipt</button>
      <button onClick={() => showToast('Cash Drawer Opened')} className={`${btnBase} ${pc('bg-[#c2410c] text-white', 'bg-[#ffedd5] text-slate-900')}`}>Open Drawer</button>
      <button onClick={() => setModal({ type: 'functions' })} className={`${btnBase} ${pc('bg-[#b91c1c] text-white', 'bg-[#fecaca] text-slate-900')}`}>Functions</button>
    </div>
  );

  const renderBeerGridHorizontal = () => (
    <div className="flex flex-col gap-1 shrink-0">
      <div className="grid grid-cols-8 gap-1 h-[clamp(24px,3.6vh,40px)]">
        {TOP_BEER_ROW1.map(b => (
          <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${b.bg}`}>{b.name}</button>
        ))}
      </div>
      <div className="grid grid-cols-8 gap-1 h-[clamp(24px,3.6vh,40px)]">
        {TOP_BEER_ROW2.map(b => (
          <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${b.bg}`}>{b.name}</button>
        ))}
      </div>
      <div className="flex gap-1 h-[clamp(48px,7.2vh,80px)]">
        <div className="w-5 bg-slate-200 text-slate-900 font-black text-[9px] rounded flex flex-col items-center justify-center leading-none border border-slate-400 shrink-0">
          <span>B</span><span>T</span><span>L</span>
        </div>
        <div className="flex-1 flex flex-col gap-1 min-h-0">
          <div className="grid grid-cols-4 gap-1 flex-1 min-h-0">
            {TOP_BEER_ROW3_BTL.map(b => (
              <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${b.bg}`}>{b.name}</button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1 flex-1 min-h-0">
            {TOP_BEER_ROW4_BTL.map(b => (
              <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${b.bg}`}>{b.name}</button>
            ))}
          </div>
        </div>
        <div className="w-5 bg-slate-200 text-slate-900 font-black text-[9px] rounded flex flex-col items-center justify-center leading-none border border-slate-400 shrink-0">
          <span>Q</span><span>R</span><span>T</span>
        </div>
        <div className="w-[36%] flex flex-col gap-1 shrink-0 min-h-0">
          <div className="grid grid-cols-2 gap-1 flex-1 pr-[34%] min-h-0">
            {TOP_BEER_ROW3_QRT.map(b => (
              <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${b.bg}`}>{b.name}</button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1 flex-1 min-h-0">
            {TOP_BEER_ROW4_QRT.map(b => (
              <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${b.bg}`}>{b.name}</button>
            ))}
            <button onClick={() => showToast('Split Item Mode')} className={`${btnBase} bg-black text-white`}>Split Item</button>
          </div>
        </div>
      </div>
    </div>
  );

  const getPastelTapBg = (name) => {
    if (name.includes('Cider') || name.includes('Pink Gin') || name.includes('Hyoketsu')) return 'bg-[#fbcfe8] text-slate-900';
    if (name.includes('Panhead')) return 'bg-[#c7d2fe] text-slate-900';
    return 'bg-[#bae6fd] text-slate-900';
  };
  const getPastelBtlBg = (name) => {
    if (name.includes('0%') || name.includes('2.5%')) return 'bg-[#fef08a] text-slate-900';
    return 'bg-[#bbf7d0] text-slate-900';
  };
  const getPastelQrtBg = () => 'bg-[#fed7aa] text-slate-900';

  const renderBeerGridCompact = () => (
    <div className="flex flex-col gap-1 h-full min-h-0">
      <div className={`${pc('bg-slate-900 text-amber-400', 'bg-[#bae6fd] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0`}>Tap Beers & Cider</div>
      <div className="grid grid-cols-2 gap-1 flex-[8] min-h-0" style={{ gridAutoRows: '1fr' }}>
        {[...TOP_BEER_ROW1, ...TOP_BEER_ROW2].map((b) => (
          <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${isPastel ? getPastelTapBg(b.name) : b.bg} h-full`}>{b.name}</button>
        ))}
      </div>
      <div className={`${pc('bg-slate-200 text-slate-900', 'bg-[#bbf7d0] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0`}>BTL & 0% / Low</div>
      <div className="grid grid-cols-3 gap-1 flex-[3] min-h-0" style={{ gridAutoRows: '1fr' }}>
        {[...TOP_BEER_ROW3_BTL, ...TOP_BEER_ROW4_BTL].map((b) => (
          <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${isPastel ? getPastelBtlBg(b.name) : b.bg} h-full`}>{b.name}</button>
        ))}
      </div>
      <div className={`${pc('bg-slate-200 text-slate-900', 'bg-[#fed7aa] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0`}>QRT & Split</div>
      <div className="grid grid-cols-3 gap-1 flex-[2] min-h-0" style={{ gridAutoRows: '1fr' }}>
        {[...TOP_BEER_ROW3_QRT, ...TOP_BEER_ROW4_QRT].map((b) => (
          <button key={b.name} onClick={() => addItem(b.name, b.price, 'Beer', 'Beverage')} className={`${btnBase} ${isPastel ? getPastelQrtBg() : b.bg} h-full`}>{b.name}</button>
        ))}
        <button onClick={() => showToast('Split Item Mode')} className={`${btnBase} ${pc('bg-black text-white', 'bg-[#cbd5e1] text-slate-900')} h-full`}>Split Item</button>
      </div>
    </div>
  );

  const renderSubTabs = () => (
    <>
      {mainMode === 'Beverage' && (
        <div className="grid grid-cols-8 gap-1 h-[clamp(26px,3.7vh,40px)] shrink-0">
          {BEVERAGE_CATEGORIES.map(t => (
            <button key={t} onClick={() => setSubTab(t)} className={`${btnBase} ${subTab === t ? (t === 'FAST BAR' ? pc('bg-amber-500 text-slate-950 ring-2 ring-white', 'bg-[#fde68a] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#2563eb] text-white ring-2 ring-sky-300', 'bg-[#bae6fd] text-slate-900 ring-2 ring-slate-700')) : (t === 'FAST BAR' ? pc('bg-amber-700 text-white hover:bg-amber-600', 'bg-[#fef3c7] text-slate-900') : pc('bg-[#1e3a8a] text-white hover:bg-blue-800', 'bg-[#ddd6fe] text-slate-900'))}`}>{t}</button>
          ))}
          <button onClick={() => setModal({ type: 'openItem', itemType: 'Beverage' })} className={`${btnBase} ${pc('bg-[#fb7185] text-slate-950', 'bg-[#fecdd3] text-slate-900')}`}>Open Drink</button>
        </div>
      )}

      {mainMode === 'Lunch' && (
        <div className="flex gap-1 h-[clamp(26px,3.7vh,40px)] shrink-0 justify-between">
          <div className="flex gap-1 w-[45%]">
            {['Lunch', 'Kids'].map(t => (
              <button key={t} onClick={() => setSubTab(t)} className={`${btnBase} flex-1 ${subTab === t ? 'bg-[#2563eb] text-white ring-2 ring-sky-300' : 'bg-[#1e3a8a] text-white hover:bg-blue-800'}`}>{t}</button>
            ))}
          </div>
          <button onClick={() => setModal({ type: 'openItem', itemType: 'Food' })} className={`${btnBase} w-24 bg-[#fb7185] text-slate-950`}>Open Food</button>
        </div>
      )}

      {mainMode === 'Dinner' && (
        <div className="grid grid-cols-11 gap-1 h-[clamp(26px,3.7vh,40px)] shrink-0">
          {['Starters', 'Salads', 'Pizza', 'Burgers', 'Mains', 'Steaks', 'Sides', 'Dessert', 'Kids', 'SET MENU'].map(t => (
            <button key={t} onClick={() => setSubTab(t)} className={`${btnBase} ${subTab === t ? 'bg-[#0284c7] text-white ring-2 ring-sky-300' : 'bg-[#1e3a8a] text-white hover:bg-blue-800'}`}>{t}</button>
          ))}
          <button onClick={() => setModal({ type: 'openItem', itemType: 'Food' })} className={`${btnBase} bg-[#fb7185] text-slate-950`}>Open Food</button>
        </div>
      )}
    </>
  );

  const renderMenuContent = () => (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
      {/* BEVERAGE: FAST BAR */}
      {mainMode === 'Beverage' && subTab === 'FAST BAR' && (
        <div className="flex flex-col gap-1 h-full min-h-0">
          {/* Row 1: House Wines (Kopiko Bay) - Rose/Gold Theme */}
          <div className="flex flex-col gap-0.5 flex-[1.1] min-h-0">
            <div className={`${pc('bg-amber-500 text-slate-950', 'bg-[#fef08a] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0`}>House Wines — Kopiko Bay</div>
            <div className="grid grid-cols-5 gap-1 flex-1 min-h-0">
              {[
                ['House Sav Kopiko Bay', 11.0],
                ['House Pinot Gris Kopiko Bay', 11.0],
                ['House Chard Kopiko Bay', 11.0],
                ['House Red Merlot Kopiko Bay', 11.0],
                ['Kopiko Bay Pinot Noir', 11.5],
              ].map(([n, p]) => (
                <button key={n} onClick={() => addItem(n, p, 'Wine', 'Beverage')} className={`${btnBase} ${pc('bg-[#fde68a] text-slate-950', 'bg-[#fef9c3] text-slate-900')} h-full`}>{n}</button>
              ))}
            </div>
          </div>

          {/* Row 2: House Spirits (15ml / 30ml Popup) - Indigo Theme */}
          <div className="flex flex-col gap-0.5 flex-[1.2] min-h-0">
            <div className={`${pc('bg-indigo-600 text-white', 'bg-[#c7d2fe] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0`}>House Spirits (Tap for 15ml / 30ml)</div>
            <div className="grid grid-cols-6 gap-1 flex-1 min-h-0">
              {fastBarSpirits.map(sp => (
                <button key={sp.id} onClick={() => handleSpiritClick(sp)} className={`${btnBase} ${pc('bg-[#4f46e5] text-white hover:bg-indigo-500', 'bg-[#ddd6fe] text-slate-900 hover:bg-[#c7d2fe]')} h-full flex-col`}>
                  <span>{sp.baseName}</span>
                  <span className={`text-[8px] font-bold ${pc('text-indigo-200', 'text-slate-600')}`}>15 / 30ml</span>
                </button>
              ))}
            </div>
          </div>

          {/* Row 3: RTDs (Peach) + Shots (Cyan) + Redbull Cocktails (Purple) */}
          <div className="grid grid-cols-3 gap-1 flex-[1.5] min-h-0">
            <div className="flex flex-col gap-0.5 min-h-0">
              <div className={`${pc('bg-orange-500 text-slate-950', 'bg-[#fdba74] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase shrink-0`}>RTD's</div>
              <div className="grid grid-rows-3 gap-1 flex-1 min-h-0">
                <button onClick={() => addItem('Jim Beam & Coke RTD', 12, 'RTD')} className={`${btnBase} ${pc('bg-[#fb923c] text-slate-950', 'bg-[#fed7aa] text-slate-900')} h-full`}>Jim Beam & Coke RTD</button>
                <button onClick={() => addItem('Jack Daniels & Coke RTD', 13, 'RTD')} className={`${btnBase} ${pc('bg-[#f97316] text-slate-950', 'bg-[#fed7aa] text-slate-900')} h-full`}>Jack Daniels & Coke RTD</button>
                <button onClick={() => addItem('Smirnoff Red RTD', 12, 'RTD')} className={`${btnBase} ${pc('bg-[#fdba74] text-slate-950', 'bg-[#fed7aa] text-slate-900')} h-full`}>Smirnoff Red RTD</button>
              </div>
            </div>
            <div className="flex flex-col gap-0.5 min-h-0">
              <div className={`${pc('bg-cyan-500 text-slate-950', 'bg-[#67e8f9] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase shrink-0`}>Shots</div>
              <div className="grid grid-cols-2 grid-rows-2 gap-1 flex-1 min-h-0">
                <button onClick={() => addItem('Jam Donut', 12, 'Shots')} className={`${btnBase} ${pc('bg-[#38bdf8] text-slate-950', 'bg-[#a5f3fc] text-slate-900')} h-full`}>Jam Donut</button>
                <button onClick={() => addItem('Quick F*ck', 12, 'Shots')} className={`${btnBase} ${pc('bg-[#38bdf8] text-slate-950', 'bg-[#a5f3fc] text-slate-900')} h-full`}>Quick F*ck</button>
                <button onClick={() => addItem("Shankey's Whip", 12, 'Shots')} className={`${btnBase} ${pc('bg-[#0ea5e9] text-white', 'bg-[#a5f3fc] text-slate-900')} h-full`}>Shankey's Whip</button>
                <button onClick={() => addItem('Fireball Shot $10', 10, 'Shots')} className={`${btnBase} ${pc('bg-[#0ea5e9] text-white', 'bg-[#a5f3fc] text-slate-900')} h-full`}>Fireball Shot $10</button>
              </div>
            </div>
            <div className="flex flex-col gap-0.5 min-h-0">
              <div className={`${pc('bg-purple-600 text-white', 'bg-[#d8b4fe] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase shrink-0`}>Redbull Cocktails</div>
              <div className="grid grid-rows-3 gap-1 flex-1 min-h-0">
                <button onClick={() => addItem('Redbull & Vodka', 14, 'Cocktails')} className={`${btnBase} ${pc('bg-[#a855f7] text-white', 'bg-[#e9d5ff] text-slate-900')} h-full`}>Redbull & Vodka</button>
                <button onClick={() => addItem('Redbull & Jager', 14, 'Cocktails')} className={`${btnBase} ${pc('bg-[#9333ea] text-white', 'bg-[#e9d5ff] text-slate-900')} h-full`}>Redbull & Jager</button>
                <button onClick={() => addItem('Redbull & Tequila', 14, 'Cocktails')} className={`${btnBase} ${pc('bg-[#7e22ce] text-white', 'bg-[#e9d5ff] text-slate-900')} h-full`}>Redbull & Tequila</button>
              </div>
            </div>
          </div>

          {/* Row 4: Non Alcoholics (All fit) - Emerald/Mint Theme */}
          <div className="flex flex-col gap-0.5 flex-[1.8] min-h-0">
            <div className={`${pc('bg-emerald-500 text-slate-950', 'bg-[#a7f3d0] text-slate-900')} font-extrabold text-center py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0`}>Non Alcoholic</div>
            <div className="grid grid-cols-4 grid-rows-4 gap-1 flex-1 min-h-0">
              {fastBarNonAlc.map(([n, p]) => (
                <button key={n} onClick={() => addItem(n, p, 'Non Alcoholic')} className={`${btnBase} ${pc('bg-[#6ee7b7] text-slate-950', 'bg-[#d1fae5] text-slate-900')} h-full`}>{n}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BEVERAGE: Sparkling & White Wine */}
      {mainMode === 'Beverage' && subTab === 'Sparkling & White Wine' && (
        <div className="grid grid-cols-5 gap-1 h-full min-h-0">
          {WHITE_WINE_COLS.map((col, colIdx) => {
            const pastelColBg = ['bg-[#fbcfe8] text-slate-900', 'bg-[#bbf7d0] text-slate-900', 'bg-[#bae6fd] text-slate-900', 'bg-[#fef08a] text-slate-900', 'bg-[#e9d5ff] text-slate-900'][colIdx % 5];
            return (
              <div key={col.title} className="flex flex-col gap-1 h-full min-h-0">
                <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[clamp(10px,0.7vw,12px)] shrink-0">{col.title}</div>
                <div className="grid grid-rows-6 gap-1 flex-1 min-h-0">
                  {col.items.map(w => (
                    <button key={w.name} onClick={() => addItem(w.name, w.price, 'White Wine', 'Beverage')} className={`${btnBase} ${isPastel ? pastelColBg : w.bg} h-full`}>{w.name}</button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BEVERAGE: Red Wine */}
      {mainMode === 'Beverage' && subTab === 'Red Wine' && (
        <div className="flex gap-2 h-full min-h-0">
          <div className="w-[24%] flex flex-col gap-1 h-full min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[clamp(10px,0.7vw,12px)] shrink-0">Pinot Noir</div>
            <div className="grid grid-rows-4 gap-1 flex-1 min-h-0">
              {[
                { name: 'Huntaway Reserve Pinot Noir', price: 15.0 },
                { name: 'Kopiko Bay Pinot Noir', price: 11.5 },
                { name: 'Roaring Meg Pinot Noir', price: 16.0 },
                { name: 'Mt Difficulty Estate Bannockburn', price: 18.0 },
              ].map(w => (
                <button key={w.name} onClick={() => addItem(w.name, w.price, 'Red Wine', 'Beverage')} className={`${btnBase} ${pc('bg-[#fca5a5] text-slate-950', 'bg-[#fecdd3] text-slate-900')} h-full`}>{w.name}</button>
              ))}
            </div>
          </div>
          <div className="flex-1 flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[clamp(10px,0.7vw,12px)] shrink-0">Merlot / Cab.Sav / Shiraz / Port</div>
            <div className="grid grid-cols-4 gap-1.5 h-1/3 min-h-[44px]">
              <button onClick={() => addItem('House Red Merlot Kopiko Bay', 11.0, 'Red Wine')} className={`${btnBase} ${pc('bg-[#fb7185] text-slate-950', 'bg-[#fda4af] text-slate-900')} h-full`}>House Red Merlot Kopiko Bay</button>
              <button onClick={() => addItem('Cabernet Sauvignon', 13.0, 'Red Wine')} className={`${btnBase} ${pc('bg-[#f472b6] text-slate-950', 'bg-[#fbcfe8] text-slate-900')} h-full`}>Cabernet Sauvignon</button>
              <button onClick={() => addItem('Church Road Syrah', 15.0, 'Red Wine')} className={`${btnBase} ${pc('bg-[#fb923c] text-slate-950', 'bg-[#fed7aa] text-slate-900')} h-full`}>Church Road Syrah</button>
              <button onClick={() => addItem('Taylors 10 Year Tawny Port', 14.0, 'Red Wine')} className={`${btnBase} ${pc('bg-[#fde047] text-slate-950', 'bg-[#fef08a] text-slate-900')} h-full`}>Taylors 10 Year Tawny Port</button>
            </div>
          </div>
        </div>
      )}

      {/* BEVERAGE: Spirits (Consolidated 15ml / 30ml Popup) */}
      {mainMode === 'Beverage' && subTab === 'Spirits' && (
        <div className="flex flex-col gap-1 h-full min-h-0">
          <div className="grid grid-cols-7 gap-1 h-[clamp(26px,3.8vh,42px)] shrink-0">
            {['Rum / Aperitif / Brandy', 'Bourbon', 'Gin', 'Scotch / Whisky', 'Tequila / Vodka', 'Liqueur / Other', 'FAST'].map(sc => (
              <button key={sc} onClick={() => setSpiritCat(sc)} className={`${btnBase} ${spiritCat === sc ? pc('bg-[#0284c7] text-white ring-2 ring-sky-300', 'bg-[#bae6fd] text-slate-900 ring-2 ring-slate-700') : pc('bg-[#1e3a8a] text-white', 'bg-[#e0e7ff] text-slate-900')}`}>{sc}</button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1 flex-1 min-h-0" style={{ gridAutoRows: '1fr' }}>
            {groupedSpiritItems.map(s => (
              <button key={s.id} onClick={() => handleSpiritClick(s)} className={`${btnBase} ${pc('bg-[#6366f1] text-white hover:bg-indigo-500', 'bg-[#c7d2fe] text-slate-900 hover:bg-[#a5b4fc]')} h-full flex-col`}>
                <span>{s.baseName}</span>
                {(s.pour15 || s.pour30) && <span className={`text-[8px] font-bold ${pc('text-indigo-200', 'text-slate-600')}`}>15ml / 30ml</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* BEVERAGE: Cocktails & RTD's */}
      {mainMode === 'Beverage' && subTab === "Cocktails & RTD's" && (
        <div className="grid grid-cols-5 gap-1.5 h-full min-h-0">
          <div className="col-span-2 flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Cocktails</div>
            <div className="grid grid-cols-2 grid-rows-6 gap-1 flex-1 min-h-0">
              {[
                ['Aperol Spritz', 18, 'bg-[#c084fc]'], ['Frozen Strawberry Daiquiri', 19, 'bg-[#c084fc]'],
                ['Margarita', 19, 'bg-[#c084fc]'], ['Sex on the Beach', 18, 'bg-[#c084fc]'],
                ['Cosmopolitan', 18, 'bg-[#c084fc]'], ['Fizzy Lizzy', 18, 'bg-[#c084fc]'],
                ['Espresso Martini', 20, 'bg-[#c084fc]'], ['Firetini', 19, 'bg-[#a855f7] text-white'],
                ['Mojito', 19, 'bg-[#c084fc]'], ['Fireball Cocktail $12', 12, 'bg-[#a855f7] text-white'],
                ['Long Island Iced Tea', 22, 'bg-[#c084fc]'], ['Cloverless Sour (Non Alcoholic)', 12, 'bg-[#6ee7b7]'],
              ].map(([n, p, bg]) => (
                <button key={n} onClick={() => addItem(n, p, 'Cocktails')} className={`${btnBase} ${isPastel ? (n.includes('Non Alcoholic') ? 'bg-[#bbf7d0] text-slate-900' : 'bg-[#e9d5ff] text-slate-900') : `${bg} text-slate-950`} h-full`}>{n}</button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Shots</div>
            <div className="grid grid-rows-6 gap-1 flex-1 min-h-0">
              {[['Jam Donut', 12], ['Quick F*ck', 12], ["Shankey's Whip", 12], ['Fireball Shot $10', 10]].map(([n, p]) => (
                <button key={n} onClick={() => addItem(n, p, 'Shots')} className={`${btnBase} ${pc('bg-[#38bdf8] text-slate-950', 'bg-[#a5f3fc] text-slate-900')} h-full`}>{n}</button>
              ))}
              <div></div>
              <button onClick={() => showToast('Standard Pour: 30ml / Double: 60ml')} className={`${btnBase} ${pc('bg-[#f0abfc] text-slate-950', 'bg-[#fbcfe8] text-slate-900')} h-full`}>Product Information</button>
            </div>
          </div>
          <div className="col-span-2 flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">RTD's</div>
            <div className="grid grid-cols-2 grid-rows-6 gap-1 flex-1 min-h-0">
              <button onClick={() => addItem('Smirnoff Red RTD', 12, 'RTD')} className={`${btnBase} ${pc('bg-[#fb923c] text-slate-950', 'bg-[#fed7aa] text-slate-900')} h-full`}>Smirnoff Red RTD</button>
              <button onClick={() => addItem('Jack Daniels & Coke RTD', 13, 'RTD')} className={`${btnBase} ${pc('bg-[#f97316] text-slate-950', 'bg-[#fed7aa] text-slate-900')} h-full`}>Jack Daniels & Coke RTD</button>
              <button onClick={() => addItem('Jim Beam & Coke RTD', 12, 'RTD')} className={`${btnBase} ${pc('bg-[#fdba74] text-slate-950', 'bg-[#fed7aa] text-slate-900')} h-full`}>Jim Beam & Coke RTD</button>
              <div></div>
              <button onClick={() => addItem('Redbull & Jager', 14, 'RTD')} className={`${btnBase} ${pc('bg-[#a855f7] text-white', 'bg-[#e9d5ff] text-slate-900')} h-full`}>Redbull & Jager</button>
              <div></div>
              <button onClick={() => addItem('Redbull & Tequila', 14, 'RTD')} className={`${btnBase} ${pc('bg-[#a855f7] text-white', 'bg-[#e9d5ff] text-slate-900')} h-full`}>Redbull & Tequila</button>
              <div></div>
              <button onClick={() => addItem('Redbull & Vodka', 14, 'RTD')} className={`${btnBase} ${pc('bg-[#a855f7] text-white', 'bg-[#e9d5ff] text-slate-900')} h-full`}>Redbull & Vodka</button>
              <div></div>
              <button onClick={() => addItem('Cointreau & Redbull', 15, 'RTD')} className={`${btnBase} ${pc('bg-[#a855f7] text-white', 'bg-[#e9d5ff] text-slate-900')} h-full`}>Cointreau & Redbull</button>
            </div>
          </div>
        </div>
      )}

      {/* BEVERAGE: Non Alcoholic */}
      {mainMode === 'Beverage' && subTab === 'Non Alcoholic' && (
        <div className="grid grid-cols-4 gap-1 h-full min-h-0" style={{ gridAutoRows: '1fr' }}>
          {nonAlcItems.slice(0, 32).map(i => (
            <button key={i.id} onClick={() => addItem(i.name, i.price, 'Non Alcoholic')} className={`${btnBase} ${pc('bg-[#6ee7b7] text-slate-950', 'bg-[#bbf7d0] text-slate-900')} h-full`}>{i.name}</button>
          ))}
        </div>
      )}

      {/* BEVERAGE: Coffee */}
      {mainMode === 'Beverage' && subTab === 'Coffee' && (
        <div className="flex flex-col gap-1.5 h-full min-h-0">
          <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Coffee</div>
          <div className="grid grid-cols-4 grid-rows-2 gap-1 flex-[2] min-h-0">
            {['Flat White', 'Latte', 'Cappuchino', 'Chai Latte', 'Long Black', 'Short Black', 'Mocha', 'Hot Chocolate'].map((c, idx) => (
              <button key={c} onClick={() => addItem(c, 5.5, 'Coffee')} className={`${btnBase} ${idx === 3 || idx === 7 ? pc('bg-[#e2e8f0]', 'bg-[#f1f5f9]') : pc('bg-[#fca5a5]', 'bg-[#fecdd3]')} text-slate-900 h-full text-[clamp(11px,1vw,15px)]`}>{c}</button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1 flex-1 min-h-0">
            <div className="col-span-3 flex flex-col gap-1 min-h-0">
              <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Tea</div>
              <div className="grid grid-cols-3 gap-1 flex-1 min-h-0">
                {['Earl Grey', 'English Breakfast', 'Green Tea'].map(t => (
                  <button key={t} onClick={() => addItem(t, 5.0, 'Coffee')} className={`${btnBase} ${pc('bg-[#67e8f9]', 'bg-[#a5f3fc]')} text-slate-900 h-full`}>{t}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-rows-3 gap-1 min-h-0">
              {['Caramel Shot', 'Hazelnut Shot', 'Vanilla Shot'].map(s => (
                <button key={s} onClick={() => addItem(s, 1.0, 'Coffee')} className={`${btnBase} ${pc('bg-[#dbeafe]', 'bg-[#e0e7ff]')} text-slate-900 h-full`}>{s}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {mainMode === 'Lunch' && subTab === 'Lunch' && (
        <div className="w-[70%] flex flex-col gap-1 h-full min-h-0">
          <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Lunch</div>
          <div className="grid grid-cols-2 grid-rows-4 gap-1.5 flex-1 min-h-0">
            {[
              ['Toasted Sandwich w. Fries', 16.0], ['Grilled Chicken Wrap', 19.0],
              ['Hot Roast Bun w. Fries', 20.0], ['Eggs Bene', 22.0],
              ['Open Steak Sandwich w. Fries', 25.0], ['Guinness Hot Pie', 22.0],
              ['The Coasters Big Breakfast', 26.0],
            ].map(([n, p]) => (
              <button key={n} onClick={() => addItem(n, p, 'Lunch', 'Food')} className={`${btnBase} bg-[#fed7aa] text-slate-900 h-full`}>{n}</button>
            ))}
          </div>
        </div>
      )}

      {subTab === 'Kids' && (
        <div className="flex gap-2 h-full min-h-0">
          <div className="w-[34%] flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Kids Meals</div>
            <div className="grid grid-rows-4 gap-1 flex-1 min-h-0">
              {['Kids Plate', 'Kids Pasta', 'Kids Platter'].map((k, idx) => (
                <button key={k} onClick={() => addItem(k, 15.0, 'Kids', 'Food')} className={`${btnBase} ${idx === 0 ? 'bg-[#93c5fd]' : 'bg-[#f8fafc]'} text-slate-900 h-full`}>{k}</button>
              ))}
            </div>
          </div>
          <div className="w-[34%] flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Kids Desserts</div>
            <div className="grid grid-rows-4 gap-1 flex-1 min-h-0">
              <button onClick={() => addItem('Kids Sundae', 8.0, 'Kids', 'Food')} className={`${btnBase} bg-[#86efac] text-slate-900 h-full`}>Kids Sundae</button>
              <div></div>
              <button onClick={() => addItem('Kids Plate ADULTS $19', 19.0, 'Kids', 'Food')} className={`${btnBase} bg-[#dbeafe] text-slate-900 h-full`}>Kids Plate ADULTS $19</button>
            </div>
          </div>
        </div>
      )}

      {mainMode === 'Dinner' && subTab === 'Starters' && (
        <div className="flex gap-2 h-full min-h-0">
          <div className="flex-1 flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Starters</div>
            <div className="grid grid-cols-3 grid-rows-4 gap-1 flex-1 min-h-0">
              {[
                ['Fries', 12, 'bg-[#60a5fa]'], ['Wedges', 16, 'bg-[#60a5fa]'], ['Mini Garlic Loaf', 14, 'bg-[#fde68a]'],
                ['Jalepeno Bites', 15, 'bg-[#fde68a]'], ['Prawn Twisters', 18, 'bg-[#fde68a]'], ['Chicken Poppers', 20, 'bg-[#fde68a]'],
                ['Nachos', 25, 'bg-[#fde68a]'], ['Nachos Vegetarian', 23, 'bg-[#fde68a]'], ['Chilli Garlic Butter Prawns', 21, 'bg-[#fde68a]'],
                ['Pork Belly Bites', 20, 'bg-[#fde68a]'], ['Crumbed Camembert', 18, 'bg-[#fde68a]'], ['Coasters Basket', 22, 'bg-[#7dd3fc]'],
              ].map(([n, p, bg]) => (
                <button key={n} onClick={() => addItem(n, p, 'Starters', 'Food')} className={`${btnBase} ${bg} text-slate-900 h-full`}>{n}</button>
              ))}
            </div>
          </div>
          <div className="w-28 flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">BAO BUNS</div>
            <button onClick={() => addItem('Bao Buns', 20, 'Bao Buns', 'Food')} className={`${btnBase} bg-[#fb923c] text-slate-900 h-1/4`}>Bao Buns</button>
          </div>
        </div>
      )}

      {mainMode === 'Dinner' && subTab === 'Salads' && (
        <div className="w-[32%] flex flex-col gap-1 h-full min-h-0">
          <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Salads</div>
          <div className="grid grid-rows-4 gap-1 flex-1 min-h-0">
            {[['Thai Salad', 22], ['Roast Vege Salad', 22], ['Pork Belly Salad', 28]].map(([n, p]) => (
              <button key={n} onClick={() => addItem(n, p, 'Salads', 'Food')} className={`${btnBase} bg-[#86efac] text-slate-900 h-full`}>{n}</button>
            ))}
          </div>
        </div>
      )}

      {mainMode === 'Dinner' && subTab === 'Pizza' && (
        <div className="flex flex-col gap-1 h-full min-h-0">
          <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Pizza</div>
          <div className="grid grid-cols-2 grid-rows-5 gap-1 flex-1 min-h-0">
            {[
              ['Cheesy Garlic Flat Bread', 16, 'bg-[#fde047]'], ['Pesto Flat Bread', 16, 'bg-[#fde047]'],
              ['Veggie Attack', 22, 'bg-[#86efac]'], ['Pepperoni Pizza', 22, 'bg-[#fca5a5]'],
              ['Hawaiian', 22, 'bg-[#fdba74]'], ['The BBQ Grazier', 25, 'bg-[#fca5a5]'],
              ['Meatlovers Pizza', 25, 'bg-[#fdba74]'], ['Cranberry Chicken Pizza', 25, 'bg-[#fca5a5]'],
              ['DF / GF / NG Pizza Bases', 4, 'bg-[#fce7f3]'],
            ].map(([n, p, bg]) => (
              <button key={n} onClick={() => addItem(n, p, 'Pizza', 'Food')} className={`${btnBase} ${bg} text-slate-900 h-full`}>{n}</button>
            ))}
          </div>
        </div>
      )}

      {mainMode === 'Dinner' && subTab === 'Burgers' && (
        <div className="flex gap-4 h-full min-h-0">
          <div className="flex-1 flex flex-col gap-1 min-h-0">
            <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Burgers</div>
            <div className="grid grid-cols-2 grid-rows-3 gap-1 flex-1 min-h-0">
              {[['Fish Burger', 25], ['Coasters Burger', 26], ['Chicken Burger', 25], ['Pork Belly Burger', 27], ['Peri Peri Burger', 27]].map(([n, p]) => (
                <button key={n} onClick={() => addItem(n, p, 'Burgers', 'Food')} className={`${btnBase} bg-[#fed7aa] text-slate-900 h-full`}>{n}</button>
              ))}
            </div>
          </div>
          <div className="w-[30%] flex flex-col gap-1 min-h-0">
            <div className="bg-[#dc2626] text-white font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Thursday Special</div>
            <div className="grid grid-rows-3 gap-1 flex-1 min-h-0">
              <button onClick={() => addItem('1 Burger for $22', 22, 'Burgers', 'Food')} className={`${btnBase} bg-[#f8fafc] text-slate-900 h-full`}>1 Burger for $22</button>
              <button onClick={() => addItem('2 Burgers for $40', 40, 'Burgers', 'Food')} className={`${btnBase} bg-[#f8fafc] text-slate-900 h-full`}>2 Burgers for $40</button>
            </div>
          </div>
        </div>
      )}

      {mainMode === 'Dinner' && subTab === 'Mains' && (
        <div className="flex flex-col gap-1 h-full min-h-0">
          <div className="bg-white text-slate-900 font-extrabold text-center py-0.5 rounded text-[11px] shrink-0">Mains</div>
          <div className="grid grid-cols-3 grid-rows-5 gap-1 flex-1 min-h-0">
            {[
              ['Bangers & Mash', 23, 'bg-[#f1f5f9]'], ['Fish & Chips', 30, 'bg-[#7dd3fc]'], ['Pork Belly', 34, 'bg-[#f1f5f9]'],
              ['Cauli Crunch', 24, 'bg-[#f1f5f9]'], ['Chicken Schnitzel', 30, 'bg-[#f1f5f9]'], ['Fish of the Day', 34, 'bg-[#7dd3fc]'],
              ['Seafood Chowder', 25, 'bg-[#7dd3fc]'], ['Chicken Toscana', 34, 'bg-[#f1f5f9]'], ['Beef Cheek', 35, 'bg-[#f97316]'],
              ['Roast of the Moment', 28, 'bg-[#f1f5f9]'], ['Coasters Ribs', 30, 'bg-[#f1f5f9]'], ['Pasta', 29, 'bg-[#f1f5f9]'],
              ['Nachos Main', 25, 'bg-[#f1f5f9]'], ['Nachos Vegetarian Main', 23, 'bg-[#f1f5f9]'],
            ].map(([n, p, bg]) => (
              <button key={n} onClick={() => addItem(n, p, 'Mains', 'Food')} className={`${btnBase} ${bg} text-slate-900 h-full`}>{n}</button>
            ))}
          </div>
          <button onClick={() => setModal({ type: 'comment' })} className={`${btnBase} w-1/3 bg-[#fca5a5] text-slate-900 h-[clamp(26px,3.8vh,42px)] shrink-0`}>CHANGES</button>
        </div>
      )}

      {mainMode === 'Dinner' && subTab === 'Steaks' && (
        <div className="grid grid-cols-3 gap-1.5 h-full min-h-0" style={{ gridAutoRows: '1fr' }}>
          {steakItems.map(i => (
            <button key={i.id} onClick={() => addItem(i.name, i.price, 'Steaks', 'Food')} className={`${btnBase} bg-[#fca5a5] text-slate-900 h-full`}>{i.name}</button>
          ))}
        </div>
      )}
      {mainMode === 'Dinner' && subTab === 'Sides' && (
        <div className="grid grid-cols-4 gap-1 h-full min-h-0" style={{ gridAutoRows: '1fr' }}>
          {sideItems.map(i => (
            <button key={i.id} onClick={() => addItem(i.name, i.price, 'Sides', 'Food')} className={`${btnBase} bg-[#fde68a] text-slate-900 h-full`}>{i.name}</button>
          ))}
        </div>
      )}
      {mainMode === 'Dinner' && subTab === 'Dessert' && (
        <div className="grid grid-cols-4 gap-1.5 h-full min-h-0" style={{ gridAutoRows: '1fr' }}>
          {dessertItems.map(i => (
            <button key={i.id} onClick={() => addItem(i.name, i.price, 'Desserts', 'Food')} className={`${btnBase} bg-[#f5d0fe] text-slate-900 h-full`}>{i.name}</button>
          ))}
        </div>
      )}
      {mainMode === 'Dinner' && subTab === 'SET MENU' && (
        <div className="grid grid-cols-3 gap-1.5 h-full min-h-0" style={{ gridAutoRows: '1fr' }}>
          {[['2 Course Set Menu', 49], ['3 Course Set Menu', 59], ['Group Banquet p/p', 65]].map(([n, p]) => (
            <button key={n} onClick={() => addItem(n, p, 'Set Menu', 'Food')} className={`${btnBase} bg-[#c4b5fd] text-slate-900 h-full`}>{n}</button>
          ))}
        </div>
      )}
    </div>
  );

  const renderFinaliseCol = (horizontal = false) => (
    <div className={horizontal ? 'grid grid-cols-5 gap-1 h-[clamp(26px,3.8vh,42px)] shrink-0' : 'w-[clamp(74px,5.8vw,96px)] flex flex-col gap-1 justify-end shrink-0'}>
      <button onClick={() => finaliseSale('Cash', 50)} className={`${btnBase} ${pc('bg-[#c7d2fe] text-slate-900', 'bg-[#e0e7ff] text-slate-900')} ${horizontal ? 'h-full' : 'h-[clamp(28px,4vh,44px)]'}`}>Finalise:{horizontal ? ' ' : <br />}50.00</button>
      <button onClick={() => finaliseSale('Cash', 20)} className={`${btnBase} ${pc('bg-[#86efac] text-slate-900', 'bg-[#dcfce7] text-slate-900')} ${horizontal ? 'h-full' : 'h-[clamp(28px,4vh,44px)]'}`}>Finalise:{horizontal ? ' ' : <br />}20.00</button>
      <button onClick={() => finaliseSale('Cash', 10)} className={`${btnBase} ${pc('bg-[#38bdf8] text-slate-900', 'bg-[#e0f2fe] text-slate-900')} ${horizontal ? 'h-full' : 'h-[clamp(28px,4vh,44px)]'}`}>Finalise:{horizontal ? ' ' : <br />}10.00</button>
      <button onClick={() => finaliseSale('Cash', 5)} className={`${btnBase} ${pc('bg-[#fed7aa] text-slate-900', 'bg-[#ffedd5] text-slate-900')} ${horizontal ? 'h-full' : 'h-[clamp(28px,4vh,44px)]'}`}>Finalise:{horizontal ? ' ' : <br />}5.00</button>
      <button onClick={() => showToast(numpadVal ? `Calc: ${numpadVal}` : 'Calculator Ready')} className={`${btnBase} ${pc('bg-[#1e293b] text-white', 'bg-[#e2e8f0] text-slate-900')} ${horizontal ? 'h-full' : 'h-[clamp(26px,3.6vh,40px)]'}`}>Calculator</button>
    </div>
  );

  const renderBottomBar = () => (
    <div className="grid grid-cols-8 gap-1 h-[clamp(32px,4.5vh,48px)] shrink-0">
      <button onClick={() => setShowFloorplan(true)} className={`${btnBase} ${pc('bg-[#f8fafc] text-slate-900', 'bg-[#f1f5f9] text-slate-900')}`}>TABLES /<br />TABS</button>
      <button onClick={() => showToast(`Saved ${selectedTable}`)} className={`${btnBase} ${pc('bg-[#f9a8d4] text-slate-900', 'bg-[#fbcfe8] text-slate-900')}`}>SAVE</button>
      <button onClick={() => setShowFloorplan(true)} className={`${btnBase} ${pc('bg-[#93c5fd] text-slate-900', 'bg-[#dbeafe] text-slate-900')}`}>Table<br />Transfer</button>
      <button onClick={() => showToast('Split-Bill Mode')} className={`${btnBase} ${pc('bg-[#e2e8f0] text-slate-900', 'bg-[#f3e8ff] text-slate-900')}`}>Split-Bill</button>
      <button onClick={() => finaliseSale('Partial Payment', parseFloat(numpadVal) || total / 2)} className={`${btnBase} ${pc('bg-[#7dd3fc] text-slate-900', 'bg-[#e0f2fe] text-slate-900')}`}>Partial<br />Payment</button>
      <button onClick={() => showToast('Cash-Out Recorded')} className={`${btnBase} ${pc('bg-[#3b82f6] text-slate-950', 'bg-[#c7d2fe] text-slate-900')}`}>Cash-Out</button>
      <button onClick={() => finaliseSale('CASH')} className={`${btnBase} ${pc('bg-[#fdba74] text-slate-950', 'bg-[#fed7aa] text-slate-900')} font-black`}>CASH</button>
      <button onClick={() => finaliseSale('EFTPOS')} className={`${btnBase} ${pc('bg-[#fca5a5] text-slate-950', 'bg-[#fecdd3] text-slate-900')} font-black`}>EFTPOS</button>
    </div>
  );

  const renderOrderAndNumpadPane = () => (
    <div className="w-[clamp(220px,18.5vw,330px)] flex flex-col gap-1 shrink-0 min-h-0">
      <button onClick={() => setModal({ type: 'member' })} className={`${btnBase} ${pc('bg-[#eab308] text-slate-950', 'bg-[#fef08a] text-slate-900')} h-[clamp(28px,3.8vh,40px)] text-[clamp(11px,0.9vw,15px)] font-extrabold shrink-0`}>
        {memberName ? `Member: ${memberName}` : 'Member'}
      </button>

      {/* White Receipt Box */}
      <div className="flex-1 bg-white text-slate-900 rounded border border-slate-400 flex flex-col min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto custom-scrollbar p-1.5 space-y-1">
          {orderLines.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-300 font-extrabold uppercase tracking-widest text-xs">Empty Order</div>
          ) : (
            orderLines.map(line => (
              <div
                key={line.id}
                onClick={() => setSelectedLineId(line.id)}
                className={`flex justify-between items-start px-1.5 py-0.5 rounded cursor-pointer text-[11px] font-bold ${selectedLineId === line.id ? 'bg-sky-200' : 'hover:bg-slate-100'}`}
              >
                <div className="flex-1 pr-1.5">
                  <span className="font-extrabold mr-1">{line.qty}x</span>
                  <span>{line.name}</span>
                  {line.comment && <div className="text-[10px] text-rose-600 italic pl-3">* {line.comment}</div>}
                </div>
                <div className="font-mono font-extrabold">${(line.price * line.qty).toFixed(2)}</div>
              </div>
            ))
          )}
        </div>
        <div className="bg-slate-200 border-t border-slate-300 px-2 py-0.5 text-slate-900 shrink-0">
          <div className="flex justify-between font-extrabold text-xs">
            <span>{numpadVal ? `Entry: ${numpadVal}` : discountAmt > 0 ? `Disc: -$${discountAmt.toFixed(2)}` : '0.00'}</span>
            <span>Total ${total.toFixed(2)}</span>
          </div>
          <div className="text-center text-[10px] text-slate-600 font-bold">Nikko Signed On</div>
        </div>
      </div>

      {/* Numpad + Line Actions */}
      <div className="grid grid-cols-4 grid-rows-4 gap-1 h-[clamp(124px,19vh,200px)] shrink-0">
        {['7', '8', '9'].map(k => (
          <button key={k} onClick={() => handleNumpad(k)} className={`${btnBase} ${pc('bg-[#334155] text-white', 'bg-[#e2e8f0] text-slate-900')} text-[clamp(13px,1.1vw,18px)]`}>{k}</button>
        ))}
        <button onClick={removeSelectedLine} className={`${btnBase} ${pc('bg-[#fca5a5] text-slate-900', 'bg-[#fecdd3] text-slate-900')}`}>Remove</button>

        {['4', '5', '6'].map(k => (
          <button key={k} onClick={() => handleNumpad(k)} className={`${btnBase} ${pc('bg-[#334155] text-white', 'bg-[#e2e8f0] text-slate-900')} text-[clamp(13px,1.1vw,18px)]`}>{k}</button>
        ))}
        <button onClick={() => showToast('Course Changed')} className={`${btnBase} ${pc('bg-[#38bdf8] text-slate-950', 'bg-[#bae6fd] text-slate-900')}`}>Change<br />Course</button>

        {['1', '2', '3'].map(k => (
          <button key={k} onClick={() => handleNumpad(k)} className={`${btnBase} ${pc('bg-[#334155] text-white', 'bg-[#e2e8f0] text-slate-900')} text-[clamp(13px,1.1vw,18px)]`}>{k}</button>
        ))}
        <button onClick={removeSelectedLine} className={`${btnBase} ${pc('bg-[#fecaca] text-slate-900', 'bg-[#ffe4e6] text-slate-900')}`}>Void Item</button>

        {['0', '00', 'C'].map(k => (
          <button key={k} onClick={() => handleNumpad(k)} className={`${btnBase} ${pc('bg-[#1e3a8a] text-white', 'bg-[#c7d2fe] text-slate-900')} text-[clamp(13px,1.1vw,18px)]`}>{k}</button>
        ))}
        <button onClick={() => finaliseSale('Tender')} className={`${btnBase} ${pc('bg-[#86efac] text-slate-950', 'bg-[#bbf7d0] text-slate-900')} font-black`}>Tender</button>
      </div>
    </div>
  );

  return (
    <div className="h-dvh w-screen bg-[#3b4754] text-slate-100 flex flex-col overflow-hidden select-none">
      {/* Top Status Bar with View Changer */}
      <div className="h-[clamp(26px,3vh,34px)] bg-[#1e242b] border-b border-slate-700 px-2 flex items-center justify-between text-[clamp(10px,0.7vw,12px)] shrink-0">
        <div className="flex items-center space-x-2 shrink-0">
          <div className="flex space-x-1">
            <span className="w-2 h-2 rounded-full bg-sky-500 inline-block"></span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block"></span>
          </div>
          <span className="font-mono font-bold text-slate-200 whitespace-nowrap">
            {dayStr} {hh}<span className={blink ? 'opacity-100' : 'opacity-0'}>:</span>{mm}
          </span>
          <span className="text-slate-300 font-bold whitespace-nowrap hidden sm:inline">{selectedTable}</span>
        </div>

        {/* VIEW CHANGER UP TOP */}
        <div className="flex items-center space-x-1 bg-slate-800/90 px-1.5 py-0.5 rounded border border-slate-600 overflow-hidden">
          <button onClick={cycleLayout} className="text-[clamp(8.5px,0.6vw,11px)] font-extrabold text-amber-400 hover:text-amber-300 pr-1 whitespace-nowrap cursor-pointer">
            VIEW:
          </button>
          {LAYOUT_OPTIONS.map(opt => (
            <button
              key={opt.id}
              onClick={() => selectLayout(opt.id)}
              className={`px-1.5 py-0.5 rounded text-[clamp(8.5px,0.6vw,11px)] font-extrabold whitespace-nowrap cursor-pointer transition-colors ${layoutMode === opt.id ? (opt.id === 'nightclub' ? 'bg-purple-500 text-white' : 'bg-emerald-500 text-slate-950') : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-3 text-slate-300 shrink-0">
          <span className="font-extrabold text-slate-100">Nikko</span>
          <span className="whitespace-nowrap hidden md:inline font-bold">{covers} Covers &nbsp; {orderLines.reduce((s, l) => s + l.qty, 0)}</span>
          <span className="text-slate-200 font-bold hidden lg:inline">General</span>
          <span className="bg-slate-700 px-1.5 py-0.5 rounded text-[10px] font-bold border border-slate-600">System</span>
        </div>
      </div>

      {/* LAYOUT 1: CLASSIC TEVALIS */}
      {layoutMode === 'classic' && (
        <div className="flex-1 flex min-h-0 p-1 gap-1">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
            {renderModeAndFunctions(false)}
            {renderBeerGridHorizontal()}
            {renderSubTabs()}
            <div className="flex-1 flex min-h-0 gap-1">
              {renderMenuContent()}
              {renderFinaliseCol(false)}
            </div>
            {renderBottomBar()}
          </div>
          {renderOrderAndNumpadPane()}
        </div>
      )}

      {/* LAYOUT 2: LEFT-HAND RECEIPT + BOTTOM BEER BAR */}
      {layoutMode === 'left-receipt' && (
        <div className="flex-1 flex min-h-0 p-1 gap-1">
          {renderOrderAndNumpadPane()}
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
            {renderModeAndFunctions(false)}
            {renderSubTabs()}
            <div className="flex-1 flex min-h-0 gap-1">
              {renderMenuContent()}
            </div>
            {renderFinaliseCol(true)}
            {renderBeerGridHorizontal()}
            {renderBottomBar()}
          </div>
        </div>
      )}

      {/* LAYOUT 3: SPLIT BAR / MENU SPEED */}
      {layoutMode === 'split-speed' && (
        <div className="flex-1 flex min-h-0 p-1 gap-1">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
            {renderModeAndFunctions(false)}
            <div className="flex-1 flex min-h-0 gap-1.5">
              <div className="w-[38%] flex flex-col min-h-0 gap-1 bg-slate-800/40 p-1 rounded border border-slate-600/60">
                <div className="flex-1 min-h-0">
                  {renderBeerGridCompact()}
                </div>
                {renderFinaliseCol(true)}
              </div>
              <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
                {renderSubTabs()}
                {renderMenuContent()}
              </div>
            </div>
            {renderBottomBar()}
          </div>
          {renderOrderAndNumpadPane()}
        </div>
      )}

      {/* LAYOUT 4: BAR EXPRESS */}
      {layoutMode === 'bar-express' && (
        <div className="flex-1 flex flex-col min-h-0 p-1 gap-1">
          {renderModeAndFunctions(false)}
          <div className="flex gap-1 shrink-0">
            <div className="flex-1 min-w-0">
              {renderBeerGridHorizontal()}
            </div>
            <div className="w-[clamp(220px,18.5vw,330px)] grid grid-cols-2 gap-1 shrink-0">
              <button onClick={() => finaliseSale('CASH')} className={`${btnBase} bg-[#fdba74] text-slate-950 font-black`}>CASH</button>
              <button onClick={() => finaliseSale('EFTPOS')} className={`${btnBase} bg-[#fca5a5] text-slate-950 font-black`}>EFTPOS</button>
              <button onClick={() => finaliseSale('Cash', 50)} className={`${btnBase} bg-[#c7d2fe] text-slate-900`}>Finalise: 50.00</button>
              <button onClick={() => finaliseSale('Cash', 20)} className={`${btnBase} bg-[#86efac] text-slate-900`}>Finalise: 20.00</button>
              <button onClick={() => finaliseSale('Cash', 10)} className={`${btnBase} bg-[#38bdf8] text-slate-900`}>Finalise: 10.00</button>
              <button onClick={() => finaliseSale('Cash', 5)} className={`${btnBase} bg-[#fed7aa] text-slate-900`}>Finalise: 5.00</button>
              <button onClick={() => setShowFloorplan(true)} className={`${btnBase} bg-[#f8fafc] text-slate-900`}>TABLES / TABS</button>
              <button onClick={() => showToast(`Saved ${selectedTable}`)} className={`${btnBase} bg-[#f9a8d4] text-slate-900`}>SAVE</button>
            </div>
          </div>
          <div className="flex-1 flex min-h-0 gap-1">
            {renderOrderAndNumpadPane()}
            <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
              {renderSubTabs()}
              {renderMenuContent()}
              <div className="grid grid-cols-5 gap-1 h-[clamp(28px,4vh,44px)] shrink-0">
                <button onClick={() => setShowFloorplan(true)} className={`${btnBase} bg-[#93c5fd] text-slate-900`}>Table Transfer</button>
                <button onClick={() => showToast('Split-Bill Mode')} className={`${btnBase} bg-[#e2e8f0] text-slate-900`}>Split-Bill</button>
                <button onClick={() => finaliseSale('Partial Payment', parseFloat(numpadVal) || total / 2)} className={`${btnBase} bg-[#7dd3fc] text-slate-900`}>Partial Payment</button>
                <button onClick={() => showToast('Cash-Out Recorded')} className={`${btnBase} bg-[#3b82f6] text-slate-950`}>Cash-Out</button>
                <button onClick={() => showToast(numpadVal ? `Calc: ${numpadVal}` : 'Calculator Ready')} className={`${btnBase} bg-[#1e293b] text-white`}>Calculator</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LAYOUT 5: THUMB ZONE */}
      {layoutMode === 'thumb-zone' && (
        <div className="flex-1 flex min-h-0 p-1 gap-1">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
            {renderModeAndFunctions(false)}
            <div className="flex-1 flex min-h-0 gap-1">
              {renderMenuContent()}
            </div>
            {renderSubTabs()}
            {renderBeerGridHorizontal()}
            {renderFinaliseCol(true)}
            {renderBottomBar()}
          </div>
          {renderOrderAndNumpadPane()}
        </div>
      )}

      {/* LAYOUT 6: SPEED RAIL */}
      {layoutMode === 'speed-rail' && (
        <div className="flex-1 flex min-h-0 p-1 gap-1">
          {renderOrderAndNumpadPane()}
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
            {renderModeAndFunctions(false)}
            <div className="flex-1 flex min-h-0 gap-1">
              <div className="w-[36%] flex flex-col min-h-0 gap-1 bg-slate-800/50 p-1 rounded border border-slate-600/60">
                <div className="flex-1 min-h-0">
                  {renderBeerGridCompact()}
                </div>
                {renderFinaliseCol(true)}
              </div>
              <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
                {renderSubTabs()}
                {renderMenuContent()}
              </div>
            </div>
            {renderBottomBar()}
          </div>
        </div>
      )}

      {/* LAYOUT 7: NIGHTCLUB (Beverage-Only Speed Rail: Far-Left Categories -> Menu -> Middle Beer/BTL/QRT -> Far-Right Receipt) */}
      {layoutMode === 'nightclub' && (
        <div className="flex-1 flex min-h-0 p-1 gap-1">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
            {renderModeAndFunctions(true)}
            <div className="flex-1 flex min-h-0 gap-1">
              {/* FAR LEFT: Beverage or Food Categories */}
              <div className="w-[clamp(96px,8.5vw,135px)] flex flex-col gap-1 shrink-0 min-h-0">
                <div className={`${mainMode === 'Beverage' ? 'bg-purple-900 text-purple-100' : 'bg-orange-700 text-orange-100'} font-extrabold text-center py-0.5 rounded text-[10px] uppercase tracking-wider shrink-0 whitespace-nowrap`}>
                  {mainMode === 'Beverage' ? 'Categories' : 'Food Menu'}
                </div>
                {mainMode === 'Beverage' ? (
                  <div className="flex-1 grid grid-rows-8 gap-1 min-h-0">
                    {BEVERAGE_CATEGORIES.map(t => (
                      <button
                        key={t}
                        onClick={() => { setMainMode('Beverage'); setSubTab(t); }}
                        className={`${btnBase} h-full ${subTab === t ? (t === 'FAST BAR' ? 'bg-amber-500 text-slate-950 ring-2 ring-white' : 'bg-[#2563eb] text-white ring-2 ring-sky-300') : (t === 'FAST BAR' ? 'bg-amber-700 text-white hover:bg-amber-600' : 'bg-[#1e3a8a] text-white hover:bg-blue-800')}`}
                      >
                        {t}
                      </button>
                    ))}
                    <button onClick={() => setModal({ type: 'openItem', itemType: 'Beverage' })} className={`${btnBase} bg-[#fb7185] text-slate-950 h-full`}>Open Drink</button>
                  </div>
                ) : (
                  <div className="flex-1 grid gap-1 min-h-0" style={{ gridAutoRows: '1fr' }}>
                    {['Starters', 'Salads', 'Pizza', 'Burgers', 'Mains', 'Steaks', 'Sides', 'Dessert', 'Kids', 'Lunch', 'SET MENU'].map(t => (
                      <button
                        key={t}
                        onClick={() => { setMainMode(t === 'Lunch' ? 'Lunch' : 'Dinner'); setSubTab(t); }}
                        className={`${btnBase} h-full ${subTab === t ? 'bg-[#ea580c] text-white ring-2 ring-amber-300' : 'bg-[#9a3412] text-white hover:bg-orange-700'}`}
                      >
                        {t}
                      </button>
                    ))}
                    <button onClick={() => setModal({ type: 'openItem', itemType: 'Food' })} className={`${btnBase} bg-[#fb7185] text-slate-950 h-full`}>Open Food</button>
                  </div>
                )}
              </div>

              {/* LEFT-CENTER: Active Beverage Category Page (FAST BAR default) */}
              <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-slate-800/30 p-1 rounded border border-slate-600/60">
                {renderMenuContent()}
              </div>

              {/* MIDDLE: Tap Beers & Cider + BTL + QRT + Finalise */}
              <div className="w-[33%] flex flex-col min-h-0 gap-1 bg-slate-800/50 p-1 rounded border border-slate-600/60 shrink-0">
                <div className="flex-1 min-h-0">
                  {renderBeerGridCompact()}
                </div>
                {renderFinaliseCol(true)}
              </div>
            </div>
            {renderBottomBar()}
          </div>

          {/* FAR RIGHT: Receipt Order List & Numpad */}
          {renderOrderAndNumpadPane()}
        </div>
      )}

      {/* LAYOUT 8: NIGHTCLUB 2 (Speed Rail Copy, Grouped Pastel Colours, Middle Tap/BTL/QRT, Far-Right Receipt) */}
      {layoutMode === 'nightclub2' && (
        <div className="flex-1 flex min-h-0 p-1 gap-1">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
            {renderModeAndFunctions(true)}
            <div className="flex-1 flex min-h-0 gap-1">
              <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-1">
                {renderSubTabs()}
                {renderMenuContent()}
              </div>
              <div className="w-[36%] flex flex-col min-h-0 gap-1 bg-slate-800/40 p-1 rounded border border-slate-500/50">
                <div className="flex-1 min-h-0">
                  {renderBeerGridCompact()}
                </div>
                {renderFinaliseCol(true)}
              </div>
            </div>
            {renderBottomBar()}
          </div>
          {/* FAR RIGHT: Receipt Order List & Numpad */}
          {renderOrderAndNumpadPane()}
        </div>
      )}

      {/* 15ml / 30ml POUR SIZE POPUP */}
      {pourModal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center" onClick={() => setPourModal(null)}>
          <div className="bg-slate-800 border-2 border-indigo-400 rounded-2xl p-5 w-[400px] shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="text-xs font-extrabold uppercase tracking-widest text-indigo-300">Select Pour Size</div>
              <h3 className="font-black text-2xl text-white mt-1">{pourModal.baseName}</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {pourModal.pour15 && (
                <button
                  onClick={() => {
                    addItem(pourModal.pour15.name, pourModal.pour15.price, pourModal.category, 'Beverage');
                    setPourModal(null);
                  }}
                  className="py-6 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xl shadow-lg active:scale-95 transition-transform flex flex-col items-center justify-center cursor-pointer"
                >
                  <span>15ml</span>
                  <span className="text-base font-extrabold mt-1">${pourModal.pour15.price.toFixed(2)}</span>
                </button>
              )}
              {pourModal.pour30 && (
                <button
                  onClick={() => {
                    addItem(pourModal.pour30.name, pourModal.pour30.price, pourModal.category, 'Beverage');
                    setPourModal(null);
                  }}
                  className="py-6 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-black text-xl shadow-lg active:scale-95 transition-transform flex flex-col items-center justify-center cursor-pointer"
                >
                  <span>30ml</span>
                  <span className="text-base font-extrabold mt-1">${pourModal.pour30.price.toFixed(2)}</span>
                </button>
              )}
            </div>
            <button onClick={() => setPourModal(null)} className="w-full py-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl font-extrabold text-sm cursor-pointer">Cancel</button>
          </div>
        </div>
      )}

      {/* FLOORPLAN OVERLAY */}
      {showFloorplan && (
        <div className="fixed inset-0 bg-[#1e293b] z-50 flex p-2 gap-2">
          <div className="w-44 bg-[#273549] rounded border border-slate-600 flex flex-col justify-between p-1.5 shrink-0">
            <div className="flex flex-col gap-1.5">
              <div className="text-center font-extrabold text-sm py-1 text-slate-200 border-b border-slate-600">Floorplan</div>
              <button onClick={() => setFloorplanFilter('Tables')} className={`${btnBase} h-12 ${floorplanFilter === 'Tables' ? 'bg-slate-600 text-white' : 'bg-slate-700/60 text-slate-300'}`}>Tables</button>
              <button onClick={() => setFloorplanFilter('Tabs')} className={`${btnBase} h-12 ${floorplanFilter === 'Tabs' ? 'bg-slate-600 text-white' : 'bg-slate-700/60 text-slate-300'}`}>Tabs</button>
            </div>
            <div className="flex flex-col gap-1.5">
              <button onClick={() => setShowFloorplan(false)} className={`${btnBase} bg-[#7f1d1d] text-white h-10 text-xs`}>Quick Menu</button>
              <button onClick={() => showToast('Minimum Spend Set')} className={`${btnBase} bg-[#334155] text-white h-10 text-xs`}>Minimum Spend</button>
              <button onClick={() => showToast('Maximum Spend Set')} className={`${btnBase} bg-[#334155] text-white h-10 text-xs`}>Maximum Spend</button>
              <button onClick={() => setShowFloorplan(false)} className={`${btnBase} bg-[#b91c1c] text-white h-11 text-sm`}>Exit</button>
            </div>
          </div>

          <div className="flex-1 relative bg-gradient-to-br from-[#476072] to-[#334155] rounded border border-slate-500 overflow-hidden">
            <div className="absolute left-[46.5%] top-[1%] w-2 h-[72%] bg-slate-300 rounded shadow"></div>
            <div className="absolute left-[47%] top-[33%] w-[45%] h-2 bg-slate-300 rounded shadow"></div>
            <div className="absolute left-[14%] top-[43%] bg-slate-200 text-slate-900 font-extrabold text-[10px] px-2 py-1 rounded">POS3</div>
            <div className="absolute left-[14%] top-[51%] bg-emerald-700 text-white font-extrabold text-[10px] px-2 py-1 rounded">DOOR</div>
            <div className="absolute left-[66%] top-[32%] bg-white text-slate-900 font-extrabold text-[10px] px-2 py-0.5 rounded">DOOR</div>
            <div className="absolute left-[62%] top-[43%] bg-slate-200 text-slate-900 font-extrabold text-[10px] px-2 py-1 rounded">ATM</div>
            <div className="absolute left-[70%] top-[14%] w-[10%] h-[11%] bg-slate-800/70 border border-slate-300 rounded flex items-center justify-center font-extrabold text-xs text-white">POOL TABLE</div>
            <div className="absolute left-[23%] top-[77%] bg-slate-200 text-slate-900 font-extrabold text-[10px] px-2 py-0.5 rounded">POS2</div>
            <div className="absolute left-[38%] top-[77%] bg-slate-200 text-slate-900 font-extrabold text-[10px] px-2 py-0.5 rounded">POS1</div>

            {INITIAL_TABLES.map(t => {
              const hasBal = t.total > 0 || t.active;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedTable(`Table ${t.label}`);
                    setCovers(t.covers || 2);
                    setShowFloorplan(false);
                    showToast(`Opened Table ${t.label}`);
                  }}
                  style={{
                    left: `${t.x}%`,
                    top: `${t.y}%`,
                    width: `${t.w}%`,
                    height: `${t.h}%`,
                    transform: t.rotate ? 'rotate(-35deg)' : undefined,
                  }}
                  className={`absolute rounded-lg border-2 flex flex-col items-center justify-center text-center p-0.5 shadow cursor-pointer hover:brightness-110 transition-all ${hasBal ? 'bg-[#facc15] border-yellow-200 text-slate-950' : 'bg-[#334155]/70 border-slate-300/70 text-white'}`}
                >
                  <span className="font-black text-xs leading-none">{t.label}</span>
                  {t.note && <span className="text-[9px] font-extrabold leading-tight truncate max-w-full">{t.note}</span>}
                  {t.total > 0 && <span className="text-[10px] font-black leading-none mt-0.5">${t.total.toFixed(2)}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODALS */}
      {modal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center" onClick={() => setModal(null)}>
          <div className="bg-slate-800 border-2 border-slate-600 rounded-xl p-4 w-96 shadow-2xl space-y-3" onClick={e => e.stopPropagation()}>
            {modal.type === 'openItem' && (
              <>
                <h3 className="font-extrabold text-lg">Open {modal.itemType}</h3>
                <input value={openItemName} onChange={e => setOpenItemName(e.target.value)} placeholder="Item description" className="w-full p-2 rounded bg-slate-900 border border-slate-600 text-white font-bold" />
                <input value={openItemPrice} onChange={e => setOpenItemPrice(e.target.value)} type="number" placeholder="Price ($)" className="w-full p-2 rounded bg-slate-900 border border-slate-600 text-white font-bold" />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 bg-slate-700 rounded font-extrabold">Cancel</button>
                  <button onClick={() => {
                    if (openItemName && openItemPrice) {
                      addItem(openItemName, parseFloat(openItemPrice) || 0, 'Open', modal.itemType);
                      setOpenItemName(''); setOpenItemPrice(''); setModal(null);
                    }
                  }} className="px-4 py-2 bg-emerald-600 rounded font-extrabold">Add</button>
                </div>
              </>
            )}
            {modal.type === 'comment' && (
              <>
                <h3 className="font-extrabold text-lg">Add Kitchen / Bar Comment</h3>
                <input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="e.g. No onions, extra hot" className="w-full p-2 rounded bg-slate-900 border border-slate-600 text-white font-bold" />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 bg-slate-700 rounded font-extrabold">Cancel</button>
                  <button onClick={() => {
                    if (selectedLineId && commentText) {
                      setOrderLines(prev => prev.map(l => l.id === selectedLineId ? { ...l, comment: commentText } : l));
                    }
                    setCommentText(''); setModal(null);
                  }} className="px-4 py-2 bg-emerald-600 rounded font-extrabold">Apply</button>
                </div>
              </>
            )}
            {modal.type === 'discount' && (
              <>
                <h3 className="font-extrabold text-lg">Apply Discount</h3>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 10, 15, 20, 25, 50, 100].map(pct => (
                    <button key={pct} onClick={() => { setDiscountPct(pct); setModal(null); showToast(`Discount: ${pct}%`); }} className="p-3 bg-amber-600 rounded font-extrabold">{pct}%</button>
                  ))}
                </div>
              </>
            )}
            {modal.type === 'member' && (
              <>
                <h3 className="font-extrabold text-lg">Member Lookup</h3>
                <input value={memberName} onChange={e => setMemberName(e.target.value)} placeholder="Member name or #ID" className="w-full p-2 rounded bg-slate-900 border border-slate-600 text-white font-bold" />
                <div className="flex justify-end gap-2">
                  <button onClick={() => { setMemberName(''); setModal(null); }} className="px-4 py-2 bg-slate-700 rounded font-extrabold">Clear</button>
                  <button onClick={() => setModal(null)} className="px-4 py-2 bg-amber-500 text-slate-950 rounded font-extrabold">Select</button>
                </div>
              </>
            )}
            {modal.type === 'functions' && (
              <>
                <h3 className="font-extrabold text-lg">System Functions</h3>
                <div className="grid grid-cols-2 gap-2">
                  {['No Sale', 'Wastage', 'X-Read Report', 'Reprint Last', 'Clear Order', 'Sign Off'].map(fn => (
                    <button key={fn} onClick={() => {
                      if (fn === 'Clear Order') setOrderLines([]);
                      showToast(fn);
                      setModal(null);
                    }} className="p-3 bg-slate-700 hover:bg-slate-600 rounded font-extrabold">{fn}</button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 bg-emerald-600 text-white font-extrabold px-6 py-2.5 rounded-xl shadow-2xl border border-emerald-400 z-50 text-sm">
          {toast}
        </div>
      )}
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
