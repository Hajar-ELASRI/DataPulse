import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity, ArrowUpRight, BarChart3, Bell, Box, CalendarDays, ChevronDown,
  CircleHelp, Database, Gauge, Layers3, LayoutDashboard, Radio, RotateCcw,
  Search, Settings2, ShoppingBag, SlidersHorizontal, Users, Workflow,
} from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import './styles.css';

type Overview = { revenue_today: number; orders_today: number; average_order_value: number; events_last_minute: number };
type Sale = { bucket: string; revenue: number; orders: number };
type Product = { product_name: string; category: string; orders: number; revenue: number };
type Region = { region: string; revenue: number };
type Event = { event_id: string; event_type: string; product_name: string; category: string; region: string; amount: number | null; event_ts: string };
type View = 'Dashboard' | 'Sales analytics' | 'Products' | 'Customers' | 'Live events' | 'Pipeline';
type Filters = { category: string; start_date: string; end_date: string };

const nav: { label: View; icon: typeof LayoutDashboard }[] = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Sales analytics', icon: BarChart3 },
  { label: 'Products', icon: ShoppingBag },
  { label: 'Customers', icon: Users },
  { label: 'Live events', icon: Radio },
  { label: 'Pipeline', icon: Workflow },
];
const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
const integer = (value: number) => new Intl.NumberFormat('en-US').format(value);
const chartColors = ['#d4a6c9', '#a777a4', '#765969', '#ead8e6', '#866a8a', '#b98aae'];
const localDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = localDate(new Date());
const request = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Data service unavailable');
  return response.json();
};

function App() {
  const [view, setView] = useState<View>('Dashboard');
  const [filters, setFilters] = useState<Filters>({ category: '', start_date: today, end_date: today });
  const [overview, setOverview] = useState<Overview>();
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [error, setError] = useState('');
  const query = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    return params.toString();
  }, [filters]);

  useEffect(() => {
    const load = async () => {
      try {
        const [nextOverview, nextSales, nextProducts, nextRegions, nextEvents, nextFilters] = await Promise.all([
          request<Overview>(`/api/overview?${query}`),
          request<Sale[]>(`/api/sales-over-time?${query}`),
          request<Product[]>(`/api/products?${query}`),
          request<Region[]>(`/api/regions?${query}`),
          request<Event[]>(`/api/events?limit=30&${query}`),
          request<{ categories: string[] }>('/api/filters'),
        ]);
        setOverview(nextOverview); setSales(nextSales); setProducts(nextProducts);
        setRegions(nextRegions); setEvents(nextEvents); setCategories(nextFilters.categories);
        setError('');
      } catch {
        setError('The data service is unavailable. Start the DataPulse stack to restore live metrics.');
      }
    };
    load();
    const interval = window.setInterval(load, 5000);
    return () => window.clearInterval(interval);
  }, [query]);

  const selectPeriod = (days: number) => {
    const start = new Date();
    start.setDate(start.getDate() - days + 1);
    setFilters(current => ({ ...current, start_date: localDate(start), end_date: today }));
  };
  const isPeriod = (days: number) => {
    const start = new Date();
    start.setDate(start.getDate() - days + 1);
    return filters.start_date === localDate(start) && filters.end_date === today;
  };
  const reset = () => setFilters({ category: '', start_date: today, end_date: today });

  return <div className="page-shell">
    <div className="app-frame">
      <aside className="sidebar">
        <div className="brand"><img className="brand-logo" src="/datapulse-mark.svg" alt=""/><span className="brand-wordmark">DataPulse</span></div>
        <div className="sidebar-divider"/>
        <div className="nav-group-label">Workspace</div>
        <nav aria-label="Main navigation">{nav.map(({ label, icon: Icon }) =>
          <button key={label} type="button" className={`nav-item ${view === label ? 'active' : ''}`} onClick={() => setView(label)} aria-current={view === label ? 'page' : undefined}>
            <Icon size={17}/><span>{label}</span>
          </button>
        )}</nav>
        <div className="sidebar-bottom">
          <div className="sidebar-mini"><span className="pulse-dot"/>{error ? 'API unavailable' : 'Live data connection'}</div>
          <button type="button" className="nav-item" onClick={() => setView('Pipeline')}><Settings2 size={17}/><span>System status</span></button>
          <a className="nav-item" href="/health" target="_blank" rel="noreferrer"><CircleHelp size={17}/><span>API health</span></a>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div><span className="breadcrumb">Commerce intelligence / {view}</span><h1>{view === 'Dashboard' ? 'Welcome to DataPulse' : view}</h1><p>{view === 'Dashboard' ? 'Your commerce performance, live and in focus.' : 'Explore the selected analysis window.'}</p></div>
          <div className="top-actions"><span className="live-indicator"><span className="pulse-dot"/>Live · 5s refresh</span><span className="round-icon" aria-label="Notifications"><Bell size={17}/></span><span className="avatar" aria-label="DataPulse workspace">DP</span></div>
        </header>

        <div className="toolbar">
          <div className="period-tabs" aria-label="Quick date range">
            <button type="button" className={isPeriod(1) ? 'selected' : ''} onClick={() => selectPeriod(1)}>Today</button>
            <button type="button" className={isPeriod(7) ? 'selected' : ''} onClick={() => selectPeriod(7)}>7 days</button>
            <button type="button" className={isPeriod(30) ? 'selected' : ''} onClick={() => selectPeriod(30)}>30 days</button>
          </div>
          <div className="toolbar-filters"><SlidersHorizontal size={15}/><label>Category<select value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })}><option value="">All categories</option>{categories.map(category => <option key={category} value={category}>{category}</option>)}</select></label><label className="date-label">From<input type="date" value={filters.start_date} onChange={e => setFilters({ ...filters, start_date: e.target.value })}/></label><label className="date-label">To<input type="date" value={filters.end_date} onChange={e => setFilters({ ...filters, end_date: e.target.value })}/></label><button type="button" className="reset-button" onClick={reset} aria-label="Reset filters"><RotateCcw size={15}/></button></div>
        </div>
        {error && <div className="notice" role="status">{error}</div>}

        {view === 'Dashboard' && <Dashboard overview={overview} sales={sales} products={products} events={events} regions={regions} filters={filters} onView={setView}/>}
        {view === 'Sales analytics' && <><PerformanceChart sales={sales} title="Sales performance"/><div className="analytics-grid"><OrdersChart sales={sales} filters={filters}/><CategoryChart products={products}/></div><div className="analytics-regions"><RegionsCard regions={regions}/></div></>}
        {view === 'Products' && <ProductsPage products={products}/>}
        {view === 'Live events' && <EventsPage events={events}/>}
        {view === 'Pipeline' && <PipelinePage overview={overview}/>}
        {view === 'Customers' && <div className="empty-page"><Users size={30}/><h2>Customer analytics is coming</h2><p>Customer profiles and retention metrics are not stored yet. This section will appear when those data sources are available.</p></div>}
      </main>
    </div>
  </div>;
}

function Dashboard({ overview, sales, products, events, regions, filters, onView }: { overview?: Overview; sales: Sale[]; products: Product[]; events: Event[]; regions: Region[]; filters: Filters; onView: (view: View) => void }) {
  return <>
    <div className="overview-grid">
      <div className="left-stack">
        <section className="surface holding-card"><div className="card-heading"><span>Total revenue</span><span className="small-pill"><CalendarDays size={12}/>{filters.start_date === filters.end_date ? 'Today' : 'Selected range'}<ChevronDown size={12}/></span></div><strong>{overview ? money(overview.revenue_today) : '—'}</strong><div className="holding-footer"><span><span className="pulse-dot"/>Live sales</span><span>{overview?.orders_today ?? '—'} orders</span></div></section>
        <section className="surface insight-card"><div className="insight-icon"><Gauge size={18}/></div><h2>Decisions powered by data</h2><p>Follow live orders, spot your strongest products, and explore activity as it happens.</p><button type="button" onClick={() => onView('Sales analytics')}>Explore sales insights <ArrowUpRight size={14}/></button></section>
      </div>

      <section className="surface activity-card"><div className="card-heading"><div><h2>Activity feed</h2><p>Latest events from the stream</p></div><span className="live-chip"><span className="pulse-dot"/>Live</span></div><div className="feed-tabs"><span className="selected">Recent</span><span>{overview?.events_last_minute ?? 0} / min</span></div><div className="activity-list">{events.slice(0, 5).map(event => <div className="activity-row" key={event.event_id}><span className={`event-symbol ${event.event_type}`}><Activity size={14}/></span><div><strong>{event.product_name}</strong><small>{event.event_type.replace(/_/g, ' ')} · {event.region}</small></div><span className="activity-value">{event.amount ? money(event.amount) : '—'}</span></div>)}{events.length === 0 && <p className="empty-note">No events in this period.</p>}</div><button type="button" className="text-link" onClick={() => onView('Live events')}>View all events <ArrowUpRight size={14}/></button></section>

      <section className="surface portfolio-card"><div className="card-heading"><div><h2>Top products</h2><p>Ranked by purchase revenue</p></div><button type="button" className="outline-pill" onClick={() => onView('Products')}>See all <ArrowUpRight size={13}/></button></div><div className="product-tiles">{products.slice(0, 4).map((product, index) => <div className="product-tile" key={product.product_name}><span className="tile-rank">0{index + 1}</span><strong>{money(product.revenue)}</strong><span className="tile-orders">{product.orders} orders</span><span className="tile-name">{product.product_name}</span><small>{product.category}</small></div>)}{products.length === 0 && <p className="empty-note">No products in this period.</p>}</div></section>
    </div>

    <PerformanceChart sales={sales} title="Revenue performance"/>
    <div className="analytics-grid"><OrdersChart sales={sales} filters={filters}/><CategoryChart products={products}/></div>
    <div className="bottom-grid"><RegionsCard regions={regions}/><div className="surface pulse-card"><div className="card-heading"><div><h2>Operations pulse</h2><p>Current pipeline readings</p></div><Radio size={17}/></div><div className="pulse-stat"><span>Events in the last minute</span><strong>{overview?.events_last_minute ?? '—'}</strong></div><div className="pulse-stat"><span>Average order value</span><strong>{overview ? money(overview.average_order_value) : '—'}</strong></div><button type="button" className="text-link" onClick={() => onView('Pipeline')}>Open pipeline <ArrowUpRight size={14}/></button></div></div>
  </>;
}

function PerformanceChart({ sales, title }: { sales: Sale[]; title: string }) {
  const multiDay = sales.length > 1 && sales[0].bucket.slice(0, 10) !== sales[sales.length - 1].bucket.slice(0, 10);
  return <section className="surface performance-card"><div className="card-heading performance-heading"><div><h2>{title}</h2><p>Purchase revenue across the selected period</p></div><span className="chart-legend"><i/>Revenue</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={sales} margin={{ top: 18, right: 10, bottom: 0, left: -18 }}><defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c08fb4" stopOpacity={0.42}/><stop offset="100%" stopColor="#c08fb4" stopOpacity={0}/></linearGradient></defs><CartesianGrid vertical={false} stroke="#38333c" strokeDasharray="3 5"/><XAxis dataKey="bucket" stroke="#9a929c" tickLine={false} axisLine={false} minTickGap={32} fontSize={11} tickFormatter={(value: string) => multiDay ? value.slice(5, 10) : value.slice(-5)}/><YAxis stroke="#9a929c" tickLine={false} axisLine={false} fontSize={11}/><Tooltip contentStyle={{ background: '#27232b', border: '1px solid #655967', borderRadius: 12, color: '#fff' }} formatter={(value) => money(Number(value))}/><Area type="monotone" dataKey="revenue" stroke="#d4a6c9" strokeWidth={2.5} fill="url(#revenueFill)" activeDot={{ r: 6, fill: '#f3d6e8', stroke: '#8e567e', strokeWidth: 3 }}/></AreaChart></ResponsiveContainer></div>{sales.length === 0 && <p className="chart-empty">No purchases in this period.</p>}</section>;
}

function OrdersChart({ sales, filters }: { sales: Sale[]; filters: Filters }) {
  const multiDay = filters.start_date !== filters.end_date;
  const grouped = new Map<string, number>();
  sales.forEach(({ bucket, orders }) => {
    const key = multiDay ? bucket.slice(0, 10) : bucket.slice(11, 13);
    grouped.set(key, (grouped.get(key) ?? 0) + orders);
  });
  const data = Array.from(grouped, ([period, orders]) => ({
    period: multiDay ? period.slice(5) : `${period}:00`, orders,
  }));
  return <section className="surface analytics-card"><div className="card-heading"><div><h2>Orders over time</h2><p>{multiDay ? 'Daily purchase volume' : 'Hourly purchase volume'}</p></div><span className="chart-unit">{integer(data.reduce((sum, point) => sum + point.orders, 0))} orders</span></div><div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 15, right: 6, bottom: 0, left: -20 }}><CartesianGrid vertical={false} stroke="#38333c" strokeDasharray="3 5"/><XAxis dataKey="period" stroke="#9a929c" tickLine={false} axisLine={false} minTickGap={18} fontSize={10}/><YAxis stroke="#9a929c" tickLine={false} axisLine={false} fontSize={10} allowDecimals={false}/><Tooltip cursor={{ fill: '#d4a6c918' }} contentStyle={{ background: '#27232b', border: '1px solid #655967', borderRadius: 12, color: '#fff' }} formatter={(value) => [`${integer(Number(value))} orders`, 'Purchases']}/><Bar dataKey="orders" fill="#b98aae" radius={[5, 5, 0, 0]} maxBarSize={34}/></BarChart></ResponsiveContainer></div>{data.length === 0 && <p className="analytics-empty">No orders in this period.</p>}</section>;
}

function CategoryChart({ products }: { products: Product[] }) {
  const grouped = new Map<string, number>();
  products.forEach(({ category, revenue }) => grouped.set(category, (grouped.get(category) ?? 0) + revenue));
  const data = Array.from(grouped, ([name, value]) => ({ name, value })).filter(item => item.value > 0).sort((a, b) => b.value - a.value);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return <section className="surface analytics-card"><div className="card-heading"><div><h2>Revenue by category</h2><p>Share of top-product revenue</p></div><span className="chart-unit">{data.length} categories</span></div>{data.length === 0 ? <p className="analytics-empty">No category revenue in this period.</p> : <div className="category-layout"><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="61%" outerRadius="84%" paddingAngle={data.length > 1 ? 3 : 0} stroke="none">{data.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]}/>)}</Pie><Tooltip contentStyle={{ background: '#27232b', border: '1px solid #655967', borderRadius: 12, color: '#fff' }} formatter={(value) => money(Number(value))}/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{money(total)}</strong><span>top products</span></div></div><div className="category-legend">{data.map((item, index) => <div className="category-legend-row" key={item.name}><i style={{ background: chartColors[index % chartColors.length] }}/><span>{item.name}</span><strong>{Math.round(item.value / total * 100)}%</strong></div>)}</div></div>}</section>;
}

function RegionsCard({ regions }: { regions: Region[] }) {
  const max = Math.max(1, ...regions.map(region => region.revenue));
  return <section className="surface region-card"><div className="card-heading"><div><h2>Regional sales</h2><p>Where your orders come from</p></div><Layers3 size={17}/></div>{regions.map(region => <div className="region-row" key={region.region}><div><span>{region.region}</span><strong>{money(region.revenue)}</strong></div><i><b style={{ width: `${(region.revenue / max) * 100}%` }}/></i></div>)}{regions.length === 0 && <p className="empty-note">No regional sales in this period.</p>}</section>;
}

function ProductsPage({ products }: { products: Product[] }) {
  return <section className="surface list-page"><div className="card-heading"><div><h2>Product performance</h2><p>Revenue and orders by product</p></div><Box size={18}/></div><div className="data-list">{products.map((product, index) => <div className="data-row" key={product.product_name}><span className="row-icon">{String(index + 1).padStart(2, '0')}</span><div><strong>{product.product_name}</strong><small>{product.category}</small></div><span>{product.orders} orders</span><b>{money(product.revenue)}</b></div>)}{products.length === 0 && <p className="empty-note">No products in this period.</p>}</div></section>;
}

function EventsPage({ events }: { events: Event[] }) {
  return <section className="surface list-page"><div className="card-heading"><div><h2>Streaming activity</h2><p>Latest Kafka events stored by the consumer</p></div><Radio size={18}/></div><div className="data-list">{events.map(event => <div className="data-row" key={event.event_id}><span className={`event-symbol ${event.event_type}`}><Activity size={14}/></span><div><strong>{event.product_name}</strong><small>{event.category} · {event.region}</small></div><span className="event-kind">{event.event_type.replace(/_/g, ' ')}</span><b>{event.amount ? money(event.amount) : '—'}</b></div>)}{events.length === 0 && <p className="empty-note">No events in this period.</p>}</div></section>;
}

function PipelinePage({ overview }: { overview?: Overview }) {
  const stages = [
    { name: 'Kafka ingestion', detail: `${overview?.events_last_minute ?? 0} events in the last minute`, state: 'Observed live', icon: Radio },
    { name: 'PostgreSQL query layer', detail: 'Serving current dashboard metrics', state: 'Observed live', icon: Database },
    { name: 'Spark lake batch', detail: 'Bronze, Silver and Gold Parquet outputs', state: 'Configured batch', icon: Layers3 },
    { name: 'Airflow orchestration', detail: 'Daily batch DAG verified locally', state: 'Configured batch', icon: Workflow },
  ];
  return <section className="surface list-page"><div className="card-heading"><div><h2>Pipeline status</h2><p>Live readings and configured batch stages</p></div><Search size={18}/></div><div className="pipeline-list">{stages.map(({ name, detail, state, icon: Icon }) => <div className="pipeline-row" key={name}><span className="pipeline-icon"><Icon size={18}/></span><div><strong>{name}</strong><small>{detail}</small></div><span className={`state-pill ${state === 'Observed live' ? 'observed' : ''}`}>{state}</span></div>)}</div></section>;
}

createRoot(document.getElementById('root')!).render(<App/>);
