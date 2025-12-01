import { useState, useEffect, useRef } from 'react';
import { TrendingUp, TrendingDown, Zap, Menu, Home, Settings, Brain, Clock, Target, Rss, ChevronRight, HelpCircle, ExternalLink, Flame, Search, PhoneCall, Pin, Plus, X, ChevronDown, ChevronUp, LogOut, Award, Users } from 'lucide-react';
import { supabase } from './lib/supabase';
import { LoginModal } from './components/LoginModal';
import { AdminPanel } from './components/AdminPanel';
import { getAdminSession, clearAdminSession, isAdminLoggedIn } from './utils/adminAuth';

interface Asset {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  coinGeckoId: string;
}

interface NewsItem {
  id: number;
  headline: string;
  timestamp: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  source: 'rss' | 'twitter';
  content?: string;
  author?: string;
  impacts?: { token: string; change: number }[];
  url?: string;
  sourceName?: string;
  categories?: string;
}

interface TradeSignal {
  coin: string;
  coinName: string;
  signal: 'Buy' | 'Sell' | 'Neutral';
  confidence: number;
  reasoning: string;
  leverage: string;
  entryPrice: number;
  targetPrice: number;
  stopLoss: number;
}

interface Mover {
  symbol: string;
  name: string;
  price: number;
  dailyChange: number;
  alertEnabled: boolean;
  marketCap?: number;
  volume?: number;
  high24h?: number;
  low24h?: number;
  image?: string;
}

interface TrendingCoin {
  id: string;
  name: string;
  symbol: string;
  thumb: string;
  market_cap_rank: number;
  price_btc: number;
  price_usd: number;
  score: number;
  alertEnabled: boolean;
}

interface Target {
  price: number;
  percentage: number;
}

interface ManualCall {
  id: string;
  coin_symbol: string;
  coin_name: string;
  call_type: 'spot' | 'futures';
  risk_level: 'high risk' | 'medium risk' | 'low risk';
  entry_price: number;
  stop_loss: number;
  targets: Target[];
  current_price: number | null;
  status: 'active' | 'completed' | 'stopped';
  category: 'all' | 'pins' | 'scalp' | 'hold';
  leverage: string | null;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

interface KOLAccount {
  id: string;
  account_handle: string;
  account_name: string;
  follower_count: number;
  account_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface KOLCall {
  id: string;
  kol_account_id: string;
  coin_symbol: string;
  coin_name: string;
  coin_gecko_id: string;
  call_price: number;
  call_timestamp: string;
  current_price: number | null;
  price_change_percentage: number | null;
  status: 'active' | 'closed';
  exit_price: number | null;
  exit_timestamp: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  kol_account?: KOLAccount;
}

interface KOLRequest {
  id: string;
  account_handle: string;
  requester_name: string;
  requester_email: string;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

const MOCK_NEWS: NewsItem[] = [
  {
    id: 1,
    headline: 'BIZINSIDER: Solana (SOL) Down 1.6%, but GeeFi (GEE) Gains Momentum With 10M Tokens Sold and New Institutional Interest',
    timestamp: '05:01 Dec 01',
    sentiment: 'bullish',
    source: 'rss',
    impacts: [{ token: 'GEE', change: 70 }],
    url: 'https://cryptocompare.com',
    sourceName: 'BizInsider'
  },
  {
    id: 2,
    headline: 'Ethena Ecosystem (@Ethena_Eco):sUSDe has distributed $425m+ in rewards since launch.\n\nThis represents ~40% of all returns ever paid out by reward-bearing dollar assets.\n\n@ethena_labs',
    timestamp: '04:00 Dec 01',
    sentiment: 'bullish',
    source: 'twitter',
    author: '@Ethena_Eco',
    content: 'This represents ~40% of all returns ever paid out by reward-bearing dollar assets.\n\n@ethena_labs',
    impacts: [{ token: 'sUSDe', change: 75 }],
    url: 'https://twitter.com',
    sourceName: 'Twitter'
  },
  {
    id: 3,
    headline: 'Ondo Finance (@OndoFinance):The institutional era of tokenization is here.\n\nThe NY Fed reaffirmed open blockchains and Europe\'s largest asset manager took a MMF onchain, alongside other notable moves this week.\n\nHere\'s w...',
    timestamp: '03:23 Dec 01',
    sentiment: 'bullish',
    source: 'twitter',
    author: '@OndoFinance',
    content: 'The NY Fed reaffirmed open blockchains and Europe\'s largest asset manager took a MMF onchain, alongside other notable moves this week.',
    impacts: [{ token: 'OUSG', change: 70 }],
    url: 'https://twitter.com',
    sourceName: 'Twitter'
  },
  {
    id: 4,
    headline: 'FINANCE FEEDS: China Reasserts Crypto Ban, Calls Stablecoins a Financial Threat',
    timestamp: '03:00 Dec 01',
    sentiment: 'bearish',
    source: 'rss',
    impacts: [
      { token: 'BTC', change: -70 },
      { token: 'USDT', change: -80 },
      { token: 'USDC', change: -80 }
    ],
    url: 'https://cryptocompare.com',
    sourceName: 'Finance Feeds'
  },
  {
    id: 5,
    headline: 'Bitcoin ETF sees record inflows of $1.2B',
    timestamp: '02:45 Dec 01',
    sentiment: 'bullish',
    source: 'rss',
    impacts: [{ token: 'BTC', change: 85 }],
    url: 'https://cryptocompare.com',
    sourceName: 'CryptoNews'
  },
  {
    id: 6,
    headline: 'SEC intensifies crypto regulation scrutiny',
    timestamp: '02:30 Dec 01',
    sentiment: 'bearish',
    source: 'twitter',
    author: '@SECGov',
    impacts: [
      { token: 'ETH', change: -45 },
      { token: 'BTC', change: -30 }
    ],
    url: 'https://twitter.com',
    sourceName: 'Twitter'
  },
];

const AI_REASONINGS = {
  bullish: [
    'Strong upward momentum with RSI showing bullish divergence',
    'Volume surge indicates institutional accumulation pattern',
    'Golden cross formation on 4h timeframe signals bullish trend',
    'Breaking above key resistance with strong buying pressure',
    'On-chain metrics reveal significant whale accumulation',
    'Bullish engulfing pattern confirmed with high volume',
    'Moving averages aligned for sustained uptrend',
    'Support level holding firm with reduced selling pressure',
  ],
  bearish: [
    'RSI overbought with bearish divergence forming',
    'Distribution pattern detected with declining volume',
    'Death cross formation indicates weakening momentum',
    'Failed to hold key support level with increased selling',
    'On-chain data shows whale distribution activity',
    'Bearish engulfing pattern with high volume confirmation',
    'Resistance rejection at critical Fibonacci level',
    'Moving averages turning bearish with downside pressure',
  ],
  neutral: [
    'Consolidation phase with tight range-bound price action',
    'Mixed signals from technical indicators suggest caution',
    'Low volatility period with decreasing volume',
    'Price action stuck between support and resistance',
    'Waiting for clear breakout direction confirmation',
    'Market indecision evident in current price structure',
  ],
};

const COINGECKO_ID_MAP: Record<string, string> = {
  'BTC': 'bitcoin',
  'ETH': 'ethereum',
  'SOL': 'solana',
  'BNB': 'binancecoin',
  'XRP': 'ripple',
  'ADA': 'cardano',
  'DOGE': 'dogecoin',
  'DOT': 'polkadot',
  'MATIC': 'matic-network',
  'AVAX': 'avalanche-2',
  'SHIB': 'shiba-inu',
  'LTC': 'litecoin',
  'UNI': 'uniswap',
  'LINK': 'chainlink',
  'ATOM': 'cosmos',
  'XLM': 'stellar',
  'ETC': 'ethereum-classic',
  'ALGO': 'algorand',
  'BCH': 'bitcoin-cash',
  'FIL': 'filecoin',
};

const KNOWN_CRYPTO_SYMBOLS = new Set([
  'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'DOT', 'MATIC', 'AVAX',
  'SHIB', 'LTC', 'UNI', 'LINK', 'ATOM', 'XLM', 'ETC', 'ALGO', 'BCH', 'FIL',
  'ICP', 'APT', 'ARB', 'OP', 'NEAR', 'VET', 'GRT', 'SAND', 'MANA', 'AAVE',
  'MKR', 'SNX', 'CRV', 'COMP', 'SUSHI', 'YFI', 'ZRX', 'BAT', 'ENJ', 'CHZ',
  'FLOKI', 'PEPE', 'BONK', 'WIF', 'RNDR', 'FTM', 'INJ', 'IMX', 'TIA', 'SEI',
  'SUI', 'STRK', 'JUP', 'WLD', 'PYTH', 'ORDI', 'SATS', 'RATS', 'MEME', 'TURBO'
]);

const NON_CRYPTO_CATEGORIES = new Set([
  'BUSINESS', 'MARKET', 'TRADING', 'BLOCKCHAIN', 'AIRDROP', 'CRYPTOCURRENCY',
  'SECURITY INCIDENTS', 'REGULATION', 'TECHNOLOGY', 'ANALYSIS', 'OPINION',
  'EXCHANGE', 'MINING', 'ALTCOIN', 'ICO', 'DEFI', 'NFT', 'METAVERSE', 'STABLECOIN'
]);

const extractCryptoSymbols = (categories: string): string[] => {
  if (!categories) return [];

  const categoryList = categories.split('|').map(cat => cat.trim().toUpperCase());
  const cryptoSymbols = categoryList.filter(cat =>
    KNOWN_CRYPTO_SYMBOLS.has(cat) && !NON_CRYPTO_CATEGORIES.has(cat)
  );

  return cryptoSymbols.slice(0, 3);
};

const matchCryptoWithPriceData = (
  cryptoSymbols: string[],
  priceData: Mover[]
): { token: string; change: number }[] => {
  if (!cryptoSymbols.length || !priceData.length) return [];

  const impacts: { token: string; change: number }[] = [];

  for (const symbol of cryptoSymbols) {
    const matchedCoin = priceData.find(
      coin => coin.symbol.toUpperCase() === symbol
    );

    if (matchedCoin) {
      impacts.push({
        token: symbol,
        change: Math.round(matchedCoin.dailyChange * 10) / 10
      });
    }
  }

  return impacts;
};

const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission;
  }

  return Notification.permission;
};

const sendNotification = (title: string, options?: NotificationOptions) => {
  if (!('Notification' in window)) {
    console.log('This browser does not support notifications');
    return;
  }

  if (Notification.permission === 'granted') {
    new Notification(title, options);
  }
};

function App() {
  const [assets, setAssets] = useState<Asset[]>([
    { symbol: 'BTC', name: 'Bitcoin', price: 0, change24h: 0, coinGeckoId: 'bitcoin' },
    { symbol: 'ETH', name: 'Ethereum', price: 0, change24h: 0, coinGeckoId: 'ethereum' },
    { symbol: 'SOL', name: 'Solana', price: 0, change24h: 0, coinGeckoId: 'solana' },
  ]);

  const [signals, setSignals] = useState<TradeSignal[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [news, setNews] = useState<NewsItem[]>(MOCK_NEWS);
  const [showHighImpactOnly, setShowHighImpactOnly] = useState(false);
  const [premiumNotifications, setPremiumNotifications] = useState(false);
  const [expandedNewsId, setExpandedNewsId] = useState<number | null>(null);
  const [movers, setMovers] = useState<Mover[]>([]);
  const [moversTab, setMoversTab] = useState<'gainers' | 'losers'>('gainers');
  const [activateAllMovers, setActivateAllMovers] = useState(false);
  const [trendingCoins, setTrendingCoins] = useState<TrendingCoin[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [trendingLastUpdate, setTrendingLastUpdate] = useState<string>('');
  const [activePage, setActivePage] = useState<'dashboard' | 'movers' | 'trending' | 'settings' | 'manualCalls' | 'kolIndex'>('dashboard');
  const [manualCalls, setManualCalls] = useState<ManualCall[]>([]);
  const [callsFilter, setCallsFilter] = useState<'all' | 'pins' | 'scalp' | 'hold'>('all');
  const [callsType, setCallsType] = useState<'spot' | 'futures'>('spot');
  const [showAddCallModal, setShowAddCallModal] = useState(false);
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);
  const [top10Coins, setTop10Coins] = useState<Mover[]>([]);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [kolAccounts, setKolAccounts] = useState<KOLAccount[]>([]);
  const [kolCalls, setKolCalls] = useState<KOLCall[]>([]);
  const [kolLoading, setKolLoading] = useState(false);
  const [expandedKolId, setExpandedKolId] = useState<string | null>(null);
  const [kolFilter, setKolFilter] = useState<'all' | 'active' | 'closed'>('all');
  const [kolSearchQuery, setKolSearchQuery] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestFormData, setRequestFormData] = useState({
    account_handle: '',
    requester_name: '',
    requester_email: '',
    reason: ''
  });
  const [searchNotFound, setSearchNotFound] = useState(false);
  const [highlightedKolId, setHighlightedKolId] = useState<string | null>(null);

  useEffect(() => {
    const fetchAssetPrices = async () => {
      try {
        const coinIds = assets.map(asset => asset.coinGeckoId).filter(Boolean).join(',');

        if (!coinIds) return;

        const response = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${coinIds}&vs_currencies=usd&include_24hr_change=true`
        );
        const data = await response.json();

        setAssets(prev => prev.map(asset => {
          const coinData = data[asset.coinGeckoId];
          if (coinData) {
            return {
              ...asset,
              price: coinData.usd,
              change24h: coinData.usd_24h_change,
            };
          }
          return asset;
        }));
      } catch (error) {
        console.error('Failed to fetch asset prices:', error);
      }
    };

    const fetchCryptoNews = async () => {
      try {
        const response = await fetch(
          'https://min-api.cryptocompare.com/data/v2/news/?lang=EN'
        );
        const data = await response.json();

        if (data.Data) {
          const sentimentOptions: ('bullish' | 'bearish' | 'neutral')[] = ['bullish', 'bearish', 'neutral'];

          const formattedNews: NewsItem[] = data.Data.slice(0, 6).map((item: any, index: number) => {
            const publishDate = new Date(item.published_on * 1000);
            const now = new Date();
            const hours = Math.floor((now.getTime() - publishDate.getTime()) / (1000 * 60 * 60));
            const minutes = Math.floor((now.getTime() - publishDate.getTime()) / (1000 * 60));

            const formattedTime = publishDate.toLocaleString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              month: 'short',
              day: '2-digit',
              hour12: false
            }).replace(',', '');

            let sentiment: 'bullish' | 'bearish' | 'neutral' = 'neutral';
            const title = item.title.toLowerCase();
            if (title.includes('surge') || title.includes('rally') || title.includes('bullish') ||
                title.includes('gain') || title.includes('rise') || title.includes('up') ||
                title.includes('soar') || title.includes('pump')) {
              sentiment = 'bullish';
            } else if (title.includes('crash') || title.includes('drop') || title.includes('bearish') ||
                       title.includes('fall') || title.includes('down') || title.includes('plunge') ||
                       title.includes('dump') || title.includes('decline')) {
              sentiment = 'bearish';
            } else {
              sentiment = sentimentOptions[Math.floor(Math.random() * sentimentOptions.length)];
            }

            const sourceType: 'rss' | 'twitter' = item.source_info?.name?.toLowerCase().includes('twitter') ||
                                                   item.source_info?.name?.toLowerCase().includes('x.com')
                                                   ? 'twitter' : 'rss';

            const categories = item.categories || '';
            const cryptoSymbols = extractCryptoSymbols(categories);
            const impacts = matchCryptoWithPriceData(cryptoSymbols, movers);

            return {
              id: index + 1,
              headline: item.title,
              timestamp: formattedTime,
              sentiment,
              source: sourceType,
              content: item.body?.substring(0, 150),
              impacts: impacts.length > 0 ? impacts : undefined,
              url: item.url || item.guid,
              sourceName: item.source_info?.name || item.source,
              categories,
            };
          });

          setNews(formattedNews);
        }
      } catch (error) {
        console.error('Failed to fetch crypto news:', error);
      }
    };

    const fetchMovers = async () => {
      try {
        const response = await fetch(
          'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h'
        );
        const data = await response.json();

        if (data && Array.isArray(data)) {
          const formattedMovers: Mover[] = data.map((coin: any) => ({
            symbol: coin.symbol.toUpperCase(),
            name: coin.name,
            price: coin.current_price,
            dailyChange: coin.price_change_percentage_24h || 0,
            alertEnabled: false,
            marketCap: coin.market_cap,
            volume: coin.total_volume,
            high24h: coin.high_24h,
            low24h: coin.low_24h,
            image: coin.image,
          }));

          setMovers(formattedMovers);
          setTop10Coins(formattedMovers.slice(0, 10));

          const top30Coins = data.slice(0, 30);
          const fixedSymbols = ['BTC', 'ETH', 'SOL'];
          const availableCoins = top30Coins.filter((coin: any) =>
            !fixedSymbols.includes(coin.symbol.toUpperCase())
          );

          const shuffled = [...availableCoins].sort(() => Math.random() - 0.5);
          const randomCoins = shuffled.slice(0, 2);

          const newAssets: Asset[] = [
            { symbol: 'BTC', name: 'Bitcoin', price: 0, change24h: 0, coinGeckoId: 'bitcoin' },
            { symbol: 'ETH', name: 'Ethereum', price: 0, change24h: 0, coinGeckoId: 'ethereum' },
            { symbol: 'SOL', name: 'Solana', price: 0, change24h: 0, coinGeckoId: 'solana' },
            ...randomCoins.map((coin: any) => ({
              symbol: coin.symbol.toUpperCase(),
              name: coin.name,
              price: 0,
              change24h: 0,
              coinGeckoId: coin.id,
            })),
          ];

          setAssets(newAssets);
        }
      } catch (error) {
        console.error('Failed to fetch movers:', error);
      }
    };

    const fetchTrendingCoins = async () => {
      setTrendingLoading(true);
      try {
        const response = await fetch('https://api.coingecko.com/api/v3/search/trending');
        const data = await response.json();

        if (data && data.coins && Array.isArray(data.coins)) {
          const coinIds = data.coins.map((item: any) => item.item.id).join(',');

          const priceResponse = await fetch(
            `https://api.coingecko.com/api/v3/simple/price?ids=${coinIds}&vs_currencies=usd`
          );
          const priceData = await priceResponse.json();

          const formattedTrending: TrendingCoin[] = data.coins.map((item: any) => ({
            id: item.item.id,
            name: item.item.name,
            symbol: item.item.symbol,
            thumb: item.item.thumb,
            market_cap_rank: item.item.market_cap_rank,
            price_btc: item.item.price_btc,
            price_usd: priceData[item.item.id]?.usd || 0,
            score: item.item.score,
            alertEnabled: false,
          }));

          setTrendingCoins(formattedTrending);
          const now = new Date();
          setTrendingLastUpdate(now.toLocaleTimeString());
        }
      } catch (error) {
        console.error('Failed to fetch trending coins:', error);
      } finally {
        setTrendingLoading(false);
      }
    };

    fetchMovers().then(() => {
      fetchCryptoNews();
      fetchAssetPrices();
    });

    fetchTrendingCoins();

    const priceInterval = setInterval(fetchAssetPrices, 60000);
    const newsInterval = setInterval(fetchCryptoNews, 300000);
    const moversInterval = setInterval(fetchMovers, 180000);
    const trendingInterval = setInterval(fetchTrendingCoins, 300000);
    const kolPriceInterval = setInterval(updateKOLPrices, 60000);

    return () => {
      clearInterval(priceInterval);
      clearInterval(newsInterval);
      clearInterval(moversInterval);
      clearInterval(trendingInterval);
      clearInterval(kolPriceInterval);
    };
  }, []);

  useEffect(() => {
    const fetchPrices = async () => {
      if (assets.length === 0 || !assets[0].coinGeckoId) return;

      try {
        const coinIds = assets.map(asset => asset.coinGeckoId).filter(Boolean).join(',');

        const response = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${coinIds}&vs_currencies=usd&include_24hr_change=true`
        );
        const data = await response.json();

        setAssets(prev => prev.map(asset => {
          const coinData = data[asset.coinGeckoId];
          if (coinData && asset.price === 0) {
            return {
              ...asset,
              price: coinData.usd,
              change24h: coinData.usd_24h_change,
            };
          }
          return asset;
        }));
      } catch (error) {
        console.error('Failed to fetch initial prices:', error);
      }
    };

    fetchPrices();
  }, [assets.length, assets[0]?.coinGeckoId]);

  useEffect(() => {
    if (movers.length > 0 && news.length > 0) {
      setNews(prevNews => prevNews.map(newsItem => {
        if (!newsItem.categories) return newsItem;

        const cryptoSymbols = extractCryptoSymbols(newsItem.categories);
        const impacts = matchCryptoWithPriceData(cryptoSymbols, movers);

        return {
          ...newsItem,
          impacts: impacts.length > 0 ? impacts : undefined,
        };
      }));
    }
  }, [movers]);

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    const session = getAdminSession();
    if (session) {
      setIsAdminLoggedIn(true);
      setAdminEmail(session.email);
    }
  }, []);

  useEffect(() => {
    if (movers.length === 0) return;

    const alertEnabledMovers = movers.filter(m => m.alertEnabled);
    if (alertEnabledMovers.length === 0) return;

    alertEnabledMovers.forEach(mover => {
      if (Math.abs(mover.dailyChange) >= 5) {
        const changeType = mover.dailyChange >= 0 ? '📈' : '📉';
        sendNotification(
          `${changeType} ${mover.symbol} Price Alert`,
          {
            body: `${mover.name} is ${mover.dailyChange >= 0 ? 'up' : 'down'} ${Math.abs(mover.dailyChange).toFixed(2)}% at $${mover.price.toFixed(2)}`,
            icon: mover.image,
            tag: `price-alert-${mover.symbol}`,
          }
        );
      }
    });
  }, [movers]);

  useEffect(() => {
    if (!premiumNotifications || news.length === 0) return;

    const highImpactNews = news.filter(item => item.impacts && item.impacts.length > 0);

    highImpactNews.forEach(newsItem => {
      if (newsItem.impacts && newsItem.impacts.some(impact => Math.abs(impact.change) >= 3)) {
        sendNotification(
          '🔔 High Impact News',
          {
            body: newsItem.headline.substring(0, 100) + (newsItem.headline.length > 100 ? '...' : ''),
            tag: `news-${newsItem.id}`,
          }
        );
      }
    });
  }, [news, premiumNotifications]);

  const handleNotificationToggle = async () => {
    if (!premiumNotifications) {
      const permission = await requestNotificationPermission();
      setNotificationPermission(permission);
      if (permission === 'granted') {
        setPremiumNotifications(true);
        sendNotification('🎉 Notifications Enabled', {
          body: 'You will now receive important news and trading alerts',
        });
      }
    } else {
      setPremiumNotifications(false);
    }
  };

  const fetchManualCalls = async () => {
    try {
      const { data, error } = await supabase
        .from('manual_calls')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        setManualCalls(data as ManualCall[]);
      }
    } catch (error) {
      console.error('Failed to fetch manual calls:', error);
    }
  };

  const fetchKOLData = async () => {
    setKolLoading(true);
    try {
      const { data: accounts, error: accountsError } = await supabase
        .from('kol_accounts')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (accountsError) throw accountsError;

      const { data: calls, error: callsError } = await supabase
        .from('kol_calls')
        .select(`
          *,
          kol_account:kol_accounts(*)
        `)
        .order('call_timestamp', { ascending: false });

      if (callsError) throw callsError;

      if (accounts) setKolAccounts(accounts as KOLAccount[]);
      if (calls) setKolCalls(calls as KOLCall[]);
    } catch (error) {
      console.error('Failed to fetch KOL data:', error);
    } finally {
      setKolLoading(false);
    }
  };

  const updateKOLPrices = async () => {
    if (kolCalls.length === 0) return;

    try {
      const activeCalls = kolCalls.filter(call => call.status === 'active');
      const coinIds = [...new Set(activeCalls.map(call => call.coin_gecko_id))];

      if (coinIds.length === 0) return;

      const response = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${coinIds.join(',')}&vs_currencies=usd`
      );
      const priceData = await response.json();

      for (const call of activeCalls) {
        const currentPrice = priceData[call.coin_gecko_id]?.usd;
        if (currentPrice) {
          const priceChange = ((currentPrice - call.call_price) / call.call_price) * 100;

          await supabase
            .from('kol_calls')
            .update({
              current_price: currentPrice,
              price_change_percentage: priceChange
            })
            .eq('id', call.id);
        }
      }

      fetchKOLData();
    } catch (error) {
      console.error('Failed to update KOL prices:', error);
    }
  };

  const handleKOLSearch = () => {
    const searchTerm = kolSearchQuery.trim().toLowerCase().replace('@', '');

    if (!searchTerm) {
      return;
    }

    const foundKOL = kolAccounts.find(
      account => account.account_handle.toLowerCase() === searchTerm
    );

    if (foundKOL) {
      setSearchNotFound(false);
      setExpandedKolId(foundKOL.id);
      setHighlightedKolId(foundKOL.id);

      setTimeout(() => {
        const element = document.getElementById(`kol-${foundKOL.id}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);

      setTimeout(() => {
        setHighlightedKolId(null);
      }, 3000);
    } else {
      setSearchNotFound(true);
      setRequestFormData({
        ...requestFormData,
        account_handle: searchTerm
      });
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { error } = await supabase
        .from('kol_requests')
        .insert([{
          account_handle: requestFormData.account_handle.toLowerCase(),
          requester_name: requestFormData.requester_name,
          requester_email: requestFormData.requester_email.toLowerCase(),
          reason: requestFormData.reason || null,
          status: 'pending'
        }]);

      if (error) throw error;

      alert(`Request submitted! We'll review @${requestFormData.account_handle} and notify you at ${requestFormData.requester_email}`);

      setShowRequestModal(false);
      setSearchNotFound(false);
      setRequestFormData({
        account_handle: '',
        requester_name: '',
        requester_email: '',
        reason: ''
      });
      setKolSearchQuery('');
    } catch (error) {
      console.error('Failed to submit request:', error);
      alert('Failed to submit request. Please try again.');
    }
  };

  useEffect(() => {
    fetchManualCalls();
    fetchKOLData();
  }, []);

  useEffect(() => {
    if (manualCalls.length === 0) return;

    const updateCallPrices = async () => {
      try {
        const symbols = [...new Set(manualCalls.map(call => call.coin_symbol.toLowerCase()))];

        for (const symbol of symbols) {
          const response = await fetch(
            `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&symbols=${symbol}&order=market_cap_desc&per_page=1`
          );
          const data = await response.json();

          if (data && data[0]) {
            const price = data[0].current_price;

            const callsToUpdate = manualCalls.filter(
              call => call.coin_symbol.toLowerCase() === symbol
            );

            for (const call of callsToUpdate) {
              await supabase
                .from('manual_calls')
                .update({ current_price: price })
                .eq('id', call.id);
            }
          }
        }

        await fetchManualCalls();
      } catch (error) {
        console.error('Failed to update call prices:', error);
      }
    };

    updateCallPrices();
    const interval = setInterval(updateCallPrices, 60000);

    return () => clearInterval(interval);
  }, [manualCalls.length]);

  const deleteCall = async (callId: string) => {
    if (!isAdminLoggedIn) {
      alert('Admin login required');
      return;
    }

    if (confirm('Are you sure you want to delete this call?')) {
      const { error } = await supabase
        .from('manual_calls')
        .delete()
        .eq('id', callId);

      if (!error) {
        await fetchManualCalls();
      }
    }
  };

  const handleLogoClick = () => {
    clickCountRef.current += 1;

    if (clickTimerRef.current) {
      clearTimeout(clickTimerRef.current);
    }

    if (clickCountRef.current === 3) {
      setShowLoginModal(true);
      clickCountRef.current = 0;
    } else {
      clickTimerRef.current = setTimeout(() => {
        clickCountRef.current = 0;
      }, 500);
    }
  };

  const handleLoginSuccess = (email: string) => {
    setIsAdminLoggedIn(true);
    setAdminEmail(email);
  };

  const handleLogout = async () => {
    if (confirm('Are you sure you want to logout?')) {
      await supabase.auth.signOut();
      clearAdminSession();
      setIsAdminLoggedIn(false);
      setAdminEmail('');
      setActivePage('dashboard');
    }
  };

  const generateSignals = () => {
    if (movers.length < 30) {
      console.error('Not enough market data available');
      return;
    }

    setIsGenerating(true);
    setTimeout(() => {
      // Select 5 random coins from top 30 by market cap
      const top30Coins = movers.slice(0, 30);
      const shuffled = [...top30Coins].sort(() => Math.random() - 0.5);
      const selectedCoins = shuffled.slice(0, 5);

      const newSignals: TradeSignal[] = selectedCoins.map(coin => {
        // Analyze price movement to determine signal
        const dailyChange = coin.dailyChange;
        const absChange = Math.abs(dailyChange);

        let signal: 'Buy' | 'Sell' | 'Neutral';
        let confidence: number;
        let reasoningArray: string[];

        // Determine signal based on price momentum
        if (dailyChange > 5) {
          signal = 'Buy';
          confidence = Math.min(95, 75 + Math.floor(absChange * 2));
          reasoningArray = AI_REASONINGS.bullish;
        } else if (dailyChange < -5) {
          signal = 'Sell';
          confidence = Math.min(95, 75 + Math.floor(absChange * 2));
          reasoningArray = AI_REASONINGS.bearish;
        } else if (dailyChange > 2) {
          signal = 'Buy';
          confidence = 70 + Math.floor(Math.random() * 15);
          reasoningArray = AI_REASONINGS.bullish;
        } else if (dailyChange < -2) {
          signal = 'Sell';
          confidence = 70 + Math.floor(Math.random() * 15);
          reasoningArray = AI_REASONINGS.bearish;
        } else {
          signal = 'Neutral';
          confidence = 60 + Math.floor(Math.random() * 15);
          reasoningArray = AI_REASONINGS.neutral;
        }

        const reasoning = reasoningArray[Math.floor(Math.random() * reasoningArray.length)];

        // Calculate volatility from high/low
        const volatility = coin.high24h && coin.low24h
          ? ((coin.high24h - coin.low24h) / coin.price)
          : 0.05;

        // Determine leverage based on volatility (lower leverage for higher volatility)
        let leverage: string;
        if (volatility > 0.15) {
          leverage = ['2x', '3x'][Math.floor(Math.random() * 2)];
        } else if (volatility > 0.08) {
          leverage = ['3x', '5x'][Math.floor(Math.random() * 2)];
        } else {
          leverage = ['5x', '10x', '20x'][Math.floor(Math.random() * 3)];
        }

        // Use actual current price as entry
        const entryPrice = coin.price;

        // Calculate realistic targets based on volatility and momentum
        let targetPrice: number;
        let stopLoss: number;

        if (signal === 'Buy') {
          // Target: 5-15% gain based on volatility
          const targetGain = volatility * (1 + Math.random()) + 0.05;
          targetPrice = entryPrice * (1 + targetGain);

          // Stop loss: 2-5% below entry
          const stopLossPercent = volatility * 0.5 + 0.02;
          stopLoss = entryPrice * (1 - stopLossPercent);
        } else if (signal === 'Sell') {
          // Target: 5-15% drop based on volatility
          const targetDrop = volatility * (1 + Math.random()) + 0.05;
          targetPrice = entryPrice * (1 - targetDrop);

          // Stop loss: 2-5% above entry
          const stopLossPercent = volatility * 0.5 + 0.02;
          stopLoss = entryPrice * (1 + stopLossPercent);
        } else {
          // Neutral - small movements
          targetPrice = entryPrice * (1 + (Math.random() - 0.5) * 0.03);
          stopLoss = entryPrice * (1 - 0.02);
        }

        return {
          coin: coin.symbol,
          coinName: coin.name,
          signal,
          confidence,
          reasoning,
          leverage,
          entryPrice,
          targetPrice,
          stopLoss,
        };
      });

      setSignals(newSignals);
      setIsGenerating(false);
    }, 1500);
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'text-green-400 bg-green-400/20';
      case 'bearish': return 'text-red-400 bg-red-400/20';
      default: return 'text-gray-400 bg-gray-400/20';
    }
  };

  const getSignalColor = (signal: string) => {
    switch (signal) {
      case 'Buy': return 'text-green-400';
      case 'Sell': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-full w-64 glassmorphic-strong flex-col p-6 border-r border-gray-800">
        <div
          className="flex items-center gap-3 mb-8 cursor-pointer"
          onClick={handleLogoClick}
          title="Triple-click for admin access"
        >
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center">
            <Zap className="w-6 h-6 text-slate-950" />
          </div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-green-400 to-emerald-600 bg-clip-text text-transparent">
            CryptoHub
          </h1>
        </div>

        <nav className="flex-1 space-y-2">
          <button
            onClick={() => setActivePage('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activePage === 'dashboard'
                ? 'bg-green-400/10 text-green-400 hover:bg-green-400/20'
                : 'text-gray-400 hover:bg-gray-800/50'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Dashboard</span>
          </button>
          <button
            onClick={() => setActivePage('movers')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activePage === 'movers'
                ? 'bg-green-400/10 text-green-400 hover:bg-green-400/20'
                : 'text-gray-400 hover:bg-gray-800/50'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            <span>Movers</span>
          </button>
          <button
            onClick={() => setActivePage('trending')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activePage === 'trending'
                ? 'bg-green-400/10 text-green-400 hover:bg-green-400/20'
                : 'text-gray-400 hover:bg-gray-800/50'
            }`}
          >
            <Flame className="w-5 h-5" />
            <span>Trending</span>
          </button>
          <button
            onClick={() => setActivePage('manualCalls')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activePage === 'manualCalls'
                ? 'bg-green-400/10 text-green-400 hover:bg-green-400/20'
                : 'text-gray-400 hover:bg-gray-800/50'
            }`}
          >
            <PhoneCall className="w-5 h-5" />
            <span>Manual Calls</span>
          </button>
          <button
            onClick={() => setActivePage('kolIndex')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activePage === 'kolIndex'
                ? 'bg-green-400/10 text-green-400 hover:bg-green-400/20'
                : 'text-gray-400 hover:bg-gray-800/50'
            }`}
          >
            <Award className="w-5 h-5" />
            <span>KOL Index</span>
          </button>
          <button
            onClick={() => setActivePage('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activePage === 'settings'
                ? 'bg-green-400/10 text-green-400 hover:bg-green-400/20'
                : 'text-gray-400 hover:bg-gray-800/50'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </button>
        </nav>

        <div className="glassmorphic-strong p-4 rounded-lg border border-green-400/20">
          <p className="text-sm text-gray-400 mb-2">AI Status</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 pulse-glow"></div>
            <span className="text-sm text-green-400">Online</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="md:ml-64 pb-20 md:pb-0">
        {/* Mobile Header */}
        <header className="md:hidden glassmorphic-strong p-4 flex items-center justify-between border-b border-gray-800">
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={handleLogoClick}
            title="Triple-click for admin access"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center">
              <Zap className="w-5 h-5 text-slate-950" />
            </div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-green-400 to-emerald-600 bg-clip-text text-transparent">
              CryptoHub
            </h1>
          </div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            <Menu className="w-6 h-6" />
          </button>
        </header>

        {/* Market Ticker */}
        <div className="glassmorphic-strong border-b border-gray-800 overflow-hidden relative">
          <div className="flex gap-8 py-4 ticker-scroll">
            {[...top10Coins, ...top10Coins].map((coin, index) => (
              <div key={`${coin.symbol}-${index}`} className="flex items-center gap-3 min-w-fit whitespace-nowrap">
                <span className="font-semibold text-gray-300">{coin.symbol}</span>
                <span className="text-white font-mono">${coin.price.toFixed(2)}</span>
                <span className={`flex items-center gap-1 text-sm ${coin.dailyChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {coin.dailyChange >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  {Math.abs(coin.dailyChange).toFixed(2)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Dashboard Content */}
        {activePage === 'dashboard' && (
        <div className="p-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 gap-6">
            {/* AI Trading Signals */}
            <div className="glassmorphic-strong rounded-2xl p-6 border border-green-400/20">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Brain className="w-6 h-6 text-green-400" />
                  <h2 className="text-2xl font-bold">AI Trading Signals</h2>
                </div>
                <button
                  onClick={generateSignals}
                  disabled={isGenerating}
                  className="bg-gradient-to-r from-green-400 to-emerald-600 text-slate-950 font-semibold px-6 py-3 rounded-lg hover:shadow-lg hover:shadow-green-400/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Zap className="w-5 h-5" />
                      Generate Signals
                    </>
                  )}
                </button>
              </div>

              {signals.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {signals.map((signal, index) => (
                    <div
                      key={index}
                      className={`glassmorphic-strong rounded-lg p-4 border ${
                        signal.signal === 'Buy'
                          ? 'border-green-400/40 buy-signal-glow'
                          : signal.signal === 'Sell'
                          ? 'border-red-400/30'
                          : 'border-gray-400/20'
                      }`}
                    >
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <div>
                            <span className="text-lg font-bold text-gray-200">{signal.coin}</span>
                            <p className="text-xs text-gray-500">{signal.coinName}</p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                            signal.signal === 'Buy'
                              ? 'bg-green-400/20 text-green-400'
                              : signal.signal === 'Sell'
                              ? 'bg-red-400/20 text-red-400'
                              : 'bg-gray-400/20 text-gray-400'
                          }`}>
                            {signal.leverage}
                          </span>
                        </div>
                        <p className={`text-2xl font-bold ${getSignalColor(signal.signal)}`}>
                          {signal.signal}
                        </p>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Entry:</span>
                          <span className="text-gray-200 font-mono">${signal.entryPrice.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Target:</span>
                          <span className="text-green-400 font-mono">${signal.targetPrice.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Stop Loss:</span>
                          <span className="text-red-400 font-mono">${signal.stopLoss.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-gray-700">
                          <span className="text-gray-400">Confidence:</span>
                          <span className="text-green-400 font-semibold">{signal.confidence}%</span>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-700">
                        <p className="text-xs text-gray-400 line-clamp-2">{signal.reasoning}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-400">Click "Generate Signals" to get AI trading recommendations</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* News Feed */}
              <div className="glassmorphic-strong rounded-2xl p-6 border border-gray-700">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-bold">News</h2>
                    <HelpCircle className="w-5 h-5 text-gray-500" />
                  </div>
                </div>

                <div className="mb-6 space-y-4">
                  <div className="flex items-center justify-between pb-4 border-b border-gray-700">
                    <div>
                      <p className="text-xs text-gray-500 uppercase mb-1">Premium</p>
                      <p className="text-sm text-gray-300">Important news trading notifications</p>
                    </div>
                    <button
                      onClick={handleNotificationToggle}
                      className={`relative w-12 h-6 rounded-full transition-colors ${
                        premiumNotifications ? 'bg-green-400' : 'bg-gray-600'
                      }`}
                    >
                      <div
                        className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                          premiumNotifications ? 'translate-x-6' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showHighImpactOnly}
                      onChange={(e) => setShowHighImpactOnly(e.target.checked)}
                      className="w-5 h-5 rounded border-2 border-gray-600 bg-transparent checked:bg-green-400 checked:border-green-400 cursor-pointer"
                    />
                    <span className="text-sm text-gray-300">Show only high impact news</span>
                  </label>
                </div>

                <div className="space-y-0">
                  {news.map((newsItem, index) => (
                    <div
                      key={newsItem.id}
                      className={`py-4 hover:bg-slate-900/30 transition-colors ${
                        index !== news.length - 1 ? 'border-b border-gray-800' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          {newsItem.source === 'rss' ? (
                            <Rss className="w-4 h-4 text-orange-400 flex-shrink-0" />
                          ) : (
                            <div className="w-4 h-4 flex-shrink-0">
                              <svg viewBox="0 0 24 24" fill="currentColor" className="text-gray-300">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                              </svg>
                            </div>
                          )}
                          <span className="text-xs text-gray-500">{newsItem.timestamp}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {newsItem.url && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(newsItem.url, '_blank', 'noopener,noreferrer');
                              }}
                              className="text-gray-500 hover:text-green-400 transition-colors"
                              title="View source"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => setExpandedNewsId(expandedNewsId === newsItem.id ? null : newsItem.id)}
                            className="text-gray-600 hover:text-gray-400 transition-colors"
                          >
                            <ChevronRight className={`w-4 h-4 transition-transform ${
                              expandedNewsId === newsItem.id ? 'rotate-90' : ''
                            }`} />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-gray-200 mb-3 leading-relaxed">{newsItem.headline}</p>

                      {expandedNewsId === newsItem.id && newsItem.content && (
                        <p className="text-xs text-gray-400 mb-3 leading-relaxed">{newsItem.content}</p>
                      )}

                      {newsItem.impacts && newsItem.impacts.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-gray-500">Possible impact:</span>
                          {newsItem.impacts.map((impact, idx) => (
                            <span
                              key={idx}
                              className={`text-xs font-mono ${
                                impact.change > 0 ? 'text-green-400' : 'text-red-400'
                              }`}
                            >
                              {impact.token} {impact.change > 0 ? '+' : ''}{impact.change}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Price Cards */}
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {assets.map(asset => (
                <div key={asset.symbol} className="glassmorphic-strong rounded-xl p-4 border border-gray-700 hover:border-green-400/50 transition-all hover:shadow-lg hover:shadow-green-400/10">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-sm text-gray-400">{asset.symbol}</p>
                      <p className="text-xs text-gray-500">{asset.name}</p>
                    </div>
                    <div className={`w-8 h-8 rounded-lg ${asset.change24h >= 0 ? 'bg-green-400/20' : 'bg-red-400/20'} flex items-center justify-center`}>
                      {asset.change24h >= 0 ? (
                        <TrendingUp className="w-4 h-4 text-green-400" />
                      ) : (
                        <TrendingDown className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  </div>
                  <p className="text-xl font-bold text-white mb-1">${asset.price.toFixed(2)}</p>
                  <p className={`text-sm ${asset.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {asset.change24h >= 0 ? '+' : ''}{asset.change24h.toFixed(2)}%
                  </p>
                </div>
              ))}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Movers Page */}
        {activePage === 'movers' && (
        <div className="p-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 gap-6">
            {/* Movers Section */}
            <div className="glassmorphic-strong rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-white">Movers</h2>
                  <button className="text-gray-400 hover:text-gray-300 transition-colors">
                    <HelpCircle className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-400">Activate all</span>
                  <button
                    onClick={() => {
                      setActivateAllMovers(!activateAllMovers);
                      setMovers(prev => prev.map(m => ({ ...m, alertEnabled: !activateAllMovers })));
                    }}
                    className={`relative w-12 h-6 rounded-full transition-colors ${
                      activateAllMovers ? 'bg-white' : 'bg-gray-700'
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                        activateAllMovers ? 'translate-x-6' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="flex gap-2 mb-6">
                <button
                  onClick={() => setMoversTab('gainers')}
                  className={`flex-1 py-3 rounded-lg font-medium transition-colors ${
                    moversTab === 'gainers'
                      ? 'bg-gray-700 text-white'
                      : 'bg-transparent text-gray-400 hover:text-gray-300'
                  }`}
                >
                  Gainers
                </button>
                <button
                  onClick={() => setMoversTab('losers')}
                  className={`flex-1 py-3 rounded-lg font-medium transition-colors ${
                    moversTab === 'losers'
                      ? 'bg-gray-700 text-white'
                      : 'bg-transparent text-gray-400 hover:text-gray-300'
                  }`}
                >
                  Losers
                </button>
              </div>

              <div className="mb-4">
                <div className="grid grid-cols-12 gap-4 px-4 pb-3 border-b border-gray-800">
                  <div className="col-span-1 text-xs text-gray-500">
                    {moversTab === 'gainers'
                      ? movers.filter(m => m.dailyChange > 0).length
                      : movers.filter(m => m.dailyChange < 0).length}{' '}
                    symbols
                  </div>
                  <div className="col-span-5 text-xs text-gray-500">Price</div>
                  <div className="col-span-3 text-xs text-gray-500">Daily</div>
                  <div className="col-span-3 text-xs text-gray-500 text-right">Alerts</div>
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto space-y-0">
                {movers
                  .filter(mover =>
                    moversTab === 'gainers' ? mover.dailyChange > 0 : mover.dailyChange < 0
                  )
                  .sort((a, b) =>
                    moversTab === 'gainers'
                      ? b.dailyChange - a.dailyChange
                      : a.dailyChange - b.dailyChange
                  )
                  .map((mover, index) => (
                    <div
                      key={mover.symbol}
                      className={`grid grid-cols-12 gap-4 px-4 py-4 hover:bg-slate-900/30 transition-colors ${
                        index !== movers.length - 1 ? 'border-b border-gray-800/50' : ''
                      }`}
                    >
                      <div className="col-span-1 flex items-center">
                        {mover.image ? (
                          <img
                            src={mover.image}
                            alt={mover.name}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold text-gray-300">
                            {mover.symbol.charAt(0)}
                          </div>
                        )}
                      </div>
                      <div className="col-span-5">
                        <p className="text-sm text-gray-400">{mover.symbol}</p>
                        <p className="text-sm text-white font-medium">{mover.name}</p>
                      </div>
                      <div className="col-span-3">
                        <p className="text-sm text-white">
                          {mover.price < 1
                            ? mover.price.toFixed(5)
                            : mover.price.toFixed(2)}
                        </p>
                      </div>
                      <div className="col-span-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {mover.dailyChange > 0 ? (
                            <TrendingUp className="w-4 h-4 text-green-400" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-red-400" />
                          )}
                          <p className={`text-sm font-medium ${
                            mover.dailyChange > 0 ? 'text-green-400' : 'text-red-400'
                          }`}>
                            {mover.dailyChange > 0 ? '+' : ''}{mover.dailyChange.toFixed(2)}%
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setMovers(prev =>
                              prev.map(m =>
                                m.symbol === mover.symbol
                                  ? { ...m, alertEnabled: !m.alertEnabled }
                                  : m
                              )
                            );
                          }}
                          className={`relative w-10 h-5 rounded-full transition-colors ${
                            mover.alertEnabled ? 'bg-white' : 'bg-gray-700'
                          }`}
                        >
                          <div
                            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-slate-950 transition-transform ${
                              mover.alertEnabled ? 'translate-x-5' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* KOL Index Page */}
        {activePage === 'kolIndex' && (
        <div className="p-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 gap-6">
            {/* KOL Index Header */}
            <div className="glassmorphic-strong rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Award className="w-6 h-6 text-yellow-400" />
                  <div>
                    <h2 className="text-2xl font-bold text-white">X KOL Index</h2>
                    <p className="text-sm text-gray-400 mt-1">Track performance of crypto calls from X influencers</p>
                  </div>
                </div>
                <button
                  onClick={updateKOLPrices}
                  disabled={kolLoading}
                  className="px-4 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors disabled:opacity-50 text-sm font-medium"
                >
                  {kolLoading ? 'Updating...' : 'Refresh Prices'}
                </button>
              </div>

              {/* Search Bar */}
              <div className="mb-6">
                <div className="flex gap-3">
                  <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={kolSearchQuery}
                      onChange={(e) => setKolSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleKOLSearch();
                        }
                      }}
                      placeholder="Search for a KOL by X username (e.g., elonmusk)"
                      className="w-full pl-12 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>
                  <button
                    onClick={handleKOLSearch}
                    className="px-6 py-3 bg-yellow-400 text-black rounded-lg hover:bg-yellow-500 transition-colors font-semibold"
                  >
                    Search
                  </button>
                </div>
                {searchNotFound && (
                  <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-red-400 font-semibold mb-2">
                          KOL @{requestFormData.account_handle} not tracked in our system
                        </p>
                        <p className="text-gray-400 text-sm mb-3">
                          This influencer is not currently being tracked. Would you like to submit a request to add them?
                        </p>
                        <button
                          onClick={() => {
                            setShowRequestModal(true);
                            setSearchNotFound(false);
                          }}
                          className="px-4 py-2 bg-yellow-400 text-black rounded-lg hover:bg-yellow-500 transition-colors font-semibold text-sm"
                        >
                          Submit Request
                        </button>
                      </div>
                      <button
                        onClick={() => {
                          setSearchNotFound(false);
                          setKolSearchQuery('');
                        }}
                        className="text-gray-400 hover:text-white transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Stats Overview */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-slate-900/50 rounded-lg p-4 border border-gray-800">
                  <p className="text-xs text-gray-400 mb-1">Total KOLs</p>
                  <p className="text-2xl font-bold text-white">{kolAccounts.length}</p>
                </div>
                <div className="bg-slate-900/50 rounded-lg p-4 border border-gray-800">
                  <p className="text-xs text-gray-400 mb-1">Total Calls</p>
                  <p className="text-2xl font-bold text-white">{kolCalls.length}</p>
                </div>
                <div className="bg-slate-900/50 rounded-lg p-4 border border-gray-800">
                  <p className="text-xs text-gray-400 mb-1">Active Calls</p>
                  <p className="text-2xl font-bold text-green-400">
                    {kolCalls.filter(c => c.status === 'active').length}
                  </p>
                </div>
                <div className="bg-slate-900/50 rounded-lg p-4 border border-gray-800">
                  <p className="text-xs text-gray-400 mb-1">Avg Performance</p>
                  <p className={`text-2xl font-bold ${
                    kolCalls.filter(c => c.price_change_percentage !== null).length > 0 &&
                    (kolCalls.filter(c => c.price_change_percentage !== null).reduce((acc, c) => acc + (c.price_change_percentage || 0), 0) /
                      kolCalls.filter(c => c.price_change_percentage !== null).length) >= 0
                      ? 'text-green-400'
                      : 'text-red-400'
                  }`}>
                    {kolCalls.filter(c => c.price_change_percentage !== null).length > 0
                      ? `${(kolCalls.filter(c => c.price_change_percentage !== null).reduce((acc, c) => acc + (c.price_change_percentage || 0), 0) /
                          kolCalls.filter(c => c.price_change_percentage !== null).length).toFixed(2)}%`
                      : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-6 border-b border-gray-700">
                {(['all', 'active', 'closed'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setKolFilter(filter)}
                    className={`pb-3 capitalize transition-colors ${
                      kolFilter === filter
                        ? 'text-yellow-400 border-b-2 border-yellow-400 font-semibold'
                        : 'text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {/* Recently Added KOLs */}
            {kolAccounts.length > 0 && kolFilter === 'all' && (
              <div className="glassmorphic-strong rounded-xl p-6 border border-gray-800">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-yellow-400" />
                  Recently Added KOLs
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {kolAccounts.slice(0, 3).map(account => {
                    const totalCalls = kolCalls.filter(c => c.kol_account_id === account.id).length;
                    return (
                      <button
                        key={account.id}
                        onClick={() => {
                          setExpandedKolId(account.id);
                          setHighlightedKolId(account.id);
                          setTimeout(() => {
                            const element = document.getElementById(`kol-${account.id}`);
                            if (element) {
                              element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }
                          }, 100);
                          setTimeout(() => setHighlightedKolId(null), 3000);
                        }}
                        className="p-4 bg-gray-800/30 hover:bg-gray-800/50 rounded-lg border border-gray-700 transition-all text-left"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center flex-shrink-0">
                            <Users className="w-4 h-4 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-semibold truncate">{account.account_name}</p>
                            <p className="text-xs text-blue-400 truncate">@{account.account_handle}</p>
                          </div>
                        </div>
                        <p className="text-xs text-gray-400">
                          {totalCalls} {totalCalls === 1 ? 'call' : 'calls'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* KOL Accounts & Calls */}
            {kolLoading && kolAccounts.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : kolAccounts.length === 0 ? (
              <div className="glassmorphic-strong rounded-xl p-12 border border-gray-800 text-center">
                <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 text-lg">No KOL accounts tracked yet</p>
                <p className="text-gray-500 text-sm mt-2">Admin can add KOL accounts in the admin panel</p>
              </div>
            ) : (
              <div className="space-y-4">
                {kolAccounts.map(account => {
                  const accountCalls = kolCalls.filter(call =>
                    call.kol_account_id === account.id &&
                    (kolFilter === 'all' || call.status === kolFilter)
                  );

                  if (accountCalls.length === 0 && kolFilter !== 'all') return null;

                  const totalCalls = kolCalls.filter(c => c.kol_account_id === account.id).length;
                  const activeCalls = kolCalls.filter(c => c.kol_account_id === account.id && c.status === 'active').length;
                  const profitableCalls = kolCalls.filter(c =>
                    c.kol_account_id === account.id &&
                    c.price_change_percentage !== null &&
                    c.price_change_percentage > 0
                  ).length;
                  const winRate = totalCalls > 0 ? ((profitableCalls / totalCalls) * 100).toFixed(1) : '0';

                  return (
                    <div
                      key={account.id}
                      id={`kol-${account.id}`}
                      className={`glassmorphic-strong rounded-xl border overflow-hidden transition-all duration-500 ${
                        highlightedKolId === account.id
                          ? 'border-yellow-400 shadow-lg shadow-yellow-400/50'
                          : 'border-gray-800'
                      }`}
                    >
                      {/* KOL Header */}
                      <div
                        onClick={() => setExpandedKolId(expandedKolId === account.id ? null : account.id)}
                        className="p-6 cursor-pointer hover:bg-gray-800/30 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                              <Users className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <h3 className="text-lg font-bold text-white">{account.account_name}</h3>
                              <a
                                href={account.account_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
                              >
                                @{account.account_handle}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>

                          <div className="flex items-center gap-8">
                            <div className="text-center">
                              <p className="text-xs text-gray-400">Total Calls</p>
                              <p className="text-lg font-bold text-white">{totalCalls}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-400">Active</p>
                              <p className="text-lg font-bold text-green-400">{activeCalls}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-400">Win Rate</p>
                              <p className={`text-lg font-bold ${parseFloat(winRate) >= 50 ? 'text-green-400' : 'text-red-400'}`}>
                                {winRate}%
                              </p>
                            </div>
                            <button className="text-gray-400">
                              {expandedKolId === account.id ? (
                                <ChevronUp className="w-5 h-5" />
                              ) : (
                                <ChevronDown className="w-5 h-5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Calls List */}
                      {expandedKolId === account.id && (
                        <div className="border-t border-gray-800 bg-slate-900/30">
                          {accountCalls.length === 0 ? (
                            <p className="text-center text-gray-500 py-8">No calls in this category</p>
                          ) : (
                            <div className="p-4 space-y-3">
                              {accountCalls.map(call => {
                                const priceChange = call.price_change_percentage || 0;
                                const isPositive = priceChange >= 0;
                                const timeAgo = new Date(call.call_timestamp).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                });

                                let performanceColor = 'text-gray-400';
                                let performanceBg = 'bg-gray-800/50';
                                if (priceChange > 50) {
                                  performanceColor = 'text-green-400';
                                  performanceBg = 'bg-green-400/10 border-green-400/30';
                                } else if (priceChange > 20) {
                                  performanceColor = 'text-green-400';
                                  performanceBg = 'bg-green-400/5 border-green-400/20';
                                } else if (priceChange > 0) {
                                  performanceColor = 'text-green-400';
                                  performanceBg = 'bg-green-400/5 border-gray-700';
                                } else if (priceChange < 0) {
                                  performanceColor = 'text-red-400';
                                  performanceBg = 'bg-red-400/5 border-red-400/20';
                                }

                                return (
                                  <div
                                    key={call.id}
                                    className={`p-4 rounded-lg border ${performanceBg} transition-all hover:scale-[1.01]`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                          <h4 className="text-lg font-bold text-white">{call.coin_name}</h4>
                                          <span className="text-sm text-gray-400 uppercase">{call.coin_symbol}</span>
                                          {call.status === 'closed' && (
                                            <span className="px-2 py-1 bg-gray-700 text-gray-300 text-xs rounded">
                                              Closed
                                            </span>
                                          )}
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                          <div>
                                            <p className="text-gray-400">Call Price</p>
                                            <p className="text-white font-semibold">${call.call_price.toFixed(6)}</p>
                                          </div>
                                          <div>
                                            <p className="text-gray-400">Current Price</p>
                                            <p className="text-white font-semibold">
                                              {call.current_price ? `$${call.current_price.toFixed(6)}` : 'N/A'}
                                            </p>
                                          </div>
                                          <div>
                                            <p className="text-gray-400">Performance</p>
                                            <p className={`font-bold ${performanceColor}`}>
                                              {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
                                            </p>
                                          </div>
                                          <div>
                                            <p className="text-gray-400">Called On</p>
                                            <p className="text-white font-semibold text-xs">{timeAgo}</p>
                                          </div>
                                        </div>
                                        {call.notes && (
                                          <p className="text-sm text-gray-400 mt-2 italic">{call.notes}</p>
                                        )}
                                      </div>
                                      <button
                                        onClick={() => window.open(`https://www.tradingview.com/chart/?symbol=${call.coin_symbol}USDT`, '_blank')}
                                        className="ml-4 px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors text-sm font-medium flex items-center gap-2"
                                      >
                                        <TrendingUp className="w-4 h-4" />
                                        Chart
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        )}

        {/* Settings Page */}
        {activePage === 'settings' && (
        <div className="p-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 gap-6">
            <div className="glassmorphic-strong rounded-xl p-6 border border-gray-800">
              <div className="flex items-center gap-3 mb-6">
                <Settings className="w-6 h-6 text-green-400" />
                <h2 className="text-2xl font-bold text-white">Settings</h2>
              </div>
              <div className="space-y-6">
                {isAdminLoggedIn && (
                  <>
                    <AdminPanel currentAdminEmail={adminEmail} onKOLUpdate={fetchKOLData} />
                    <div className="p-6 bg-slate-900/50 rounded-lg border border-red-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-white mb-2">Admin Session</h3>
                          <p className="text-sm text-gray-400">Sign out of your admin account</p>
                        </div>
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-semibold"
                        >
                          <LogOut className="w-4 h-4" />
                          Logout
                        </button>
                      </div>
                    </div>
                  </>
                )}
                <div className="p-6 bg-slate-900/50 rounded-lg border border-gray-700">
                  <h3 className="text-lg font-semibold text-white mb-4">Notification Preferences</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-white font-medium">Browser Notifications</p>
                        <p className="text-sm text-gray-400">
                          Status: <span className={`font-semibold ${
                            notificationPermission === 'granted' ? 'text-green-400' :
                            notificationPermission === 'denied' ? 'text-red-400' :
                            'text-yellow-400'
                          }`}>
                            {notificationPermission === 'granted' ? 'Enabled' :
                             notificationPermission === 'denied' ? 'Denied' :
                             'Not Requested'}
                          </span>
                        </p>
                      </div>
                      {notificationPermission !== 'granted' && (
                        <button
                          onClick={async () => {
                            const permission = await requestNotificationPermission();
                            setNotificationPermission(permission);
                          }}
                          className="px-4 py-2 bg-green-400 text-black rounded-lg hover:bg-green-500 transition-colors font-semibold"
                        >
                          Enable Notifications
                        </button>
                      )}
                    </div>
                    {notificationPermission === 'granted' && (
                      <div className="pt-4 border-t border-gray-700">
                        <button
                          onClick={() => {
                            sendNotification('🧪 Test Notification', {
                              body: 'Your notifications are working correctly!',
                            });
                          }}
                          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors font-semibold"
                        >
                          Send Test Notification
                        </button>
                      </div>
                    )}
                    <div className="pt-4 border-t border-gray-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white font-medium">Premium News Alerts</p>
                          <p className="text-sm text-gray-400">Get notified about high-impact news</p>
                        </div>
                        <button
                          onClick={handleNotificationToggle}
                          className={`relative w-12 h-6 rounded-full transition-colors ${
                            premiumNotifications ? 'bg-green-400' : 'bg-gray-600'
                          }`}
                        >
                          <div
                            className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                              premiumNotifications ? 'translate-x-6' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-slate-900/50 rounded-lg">
                  <h3 className="text-lg font-semibold text-white mb-2">Trading Preferences</h3>
                  <p className="text-gray-400 text-sm">Customize your trading signal parameters</p>
                </div>
                <div className="p-4 bg-slate-900/50 rounded-lg">
                  <h3 className="text-lg font-semibold text-white mb-2">Account Settings</h3>
                  <p className="text-gray-400 text-sm">Manage your account and preferences</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Trending Search Page */}
        {activePage === 'trending' && (
        <div className="p-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 gap-6">
            {/* Trending Header */}
            <div className="glassmorphic-strong rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Flame className="w-6 h-6 text-orange-400" />
                  <div>
                    <h2 className="text-2xl font-bold text-white">Trending Search</h2>
                    <p className="text-sm text-gray-400 mt-1">Top searched coins in the last 24 hours</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {trendingLastUpdate && (
                    <span className="text-xs text-gray-400">
                      Updated: {trendingLastUpdate}
                    </span>
                  )}
                  <button
                    onClick={async () => {
                      setTrendingLoading(true);
                      try {
                        const response = await fetch('https://api.coingecko.com/api/v3/search/trending');
                        const data = await response.json();

                        if (data && data.coins) {
                          const coinIds = data.coins.map((item: any) => item.item.id).join(',');

                          const priceResponse = await fetch(
                            `https://api.coingecko.com/api/v3/simple/price?ids=${coinIds}&vs_currencies=usd`
                          );
                          const priceData = await priceResponse.json();

                          const formattedTrending: TrendingCoin[] = data.coins.map((item: any) => ({
                            id: item.item.id,
                            name: item.item.name,
                            symbol: item.item.symbol,
                            thumb: item.item.thumb,
                            market_cap_rank: item.item.market_cap_rank,
                            price_btc: item.item.price_btc,
                            price_usd: priceData[item.item.id]?.usd || 0,
                            score: item.item.score,
                            alertEnabled: false,
                          }));
                          setTrendingCoins(formattedTrending);
                          setTrendingLastUpdate(new Date().toLocaleTimeString());
                        }
                      } catch (err) {
                        console.error('Failed to refresh:', err);
                      } finally {
                        setTrendingLoading(false);
                      }
                    }}
                    disabled={trendingLoading}
                    className="px-4 py-2 bg-orange-500/20 text-orange-400 rounded-lg hover:bg-orange-500/30 transition-colors disabled:opacity-50 text-sm font-medium"
                  >
                    {trendingLoading ? 'Refreshing...' : 'Refresh'}
                  </button>
                </div>
              </div>

              {/* Info Badge */}
              <div className="flex items-center gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg mb-6">
                <HelpCircle className="w-4 h-4 text-blue-400" />
                <p className="text-sm text-blue-400">
                  Rankings based on real-time user search data from CoinGecko. Updates every 10 minutes.
                </p>
              </div>

              {/* Trending Coins List */}
              <div className="space-y-4">
                {trendingLoading && trendingCoins.length === 0 ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="w-8 h-8 border-4 border-green-400 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : (
                  trendingCoins.map((coin, index) => {
                    const rank = index + 1;
                    const isTopThree = rank <= 3;
                    const rankColors = {
                      1: 'from-yellow-400 to-yellow-600',
                      2: 'from-gray-300 to-gray-500',
                      3: 'from-orange-400 to-orange-600',
                    };

                    return (
                      <div
                        key={coin.id}
                        className={`flex items-center gap-4 p-4 rounded-xl transition-all hover:scale-[1.02] ${
                          isTopThree
                            ? 'bg-gradient-to-r from-green-400/10 to-emerald-600/10 border-2 border-green-400/30'
                            : 'bg-slate-900/50 border border-gray-800 hover:border-gray-700'
                        }`}
                      >
                        {/* Rank Number */}
                        <div
                          className={`w-12 h-12 rounded-lg flex items-center justify-center font-bold text-xl ${
                            isTopThree
                              ? `bg-gradient-to-br ${rankColors[rank as 1 | 2 | 3]} text-slate-950`
                              : 'bg-gray-800 text-gray-400'
                          }`}
                        >
                          {rank}
                        </div>

                        {/* Coin Image */}
                        <img
                          src={coin.thumb}
                          alt={coin.name}
                          className="w-10 h-10 rounded-full"
                        />

                        {/* Coin Info */}
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-lg font-bold text-white">{coin.name}</h3>
                            <span className="text-sm text-gray-400 uppercase">{coin.symbol}</span>
                            {isTopThree && (
                              <Flame className="w-4 h-4 text-orange-400" />
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-400">
                              Market Cap Rank: #{coin.market_cap_rank || 'N/A'}
                            </span>
                            <span className="text-xs text-gray-500">•</span>
                            <span className="text-xs text-green-400 font-semibold">
                              ${coin.price_usd >= 0.01 ? coin.price_usd.toFixed(2) : coin.price_usd.toFixed(6)}
                            </span>
                          </div>
                        </div>

                        {/* Alert Toggle */}
                        <button
                          onClick={() => {
                            setTrendingCoins(prev =>
                              prev.map((c, i) =>
                                i === index ? { ...c, alertEnabled: !c.alertEnabled } : c
                              )
                            );
                          }}
                          className={`relative w-10 h-5 rounded-full transition-colors ${
                            coin.alertEnabled ? 'bg-white' : 'bg-gray-700'
                          }`}
                        >
                          <div
                            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-slate-950 transition-transform ${
                              coin.alertEnabled ? 'translate-x-5' : ''
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* Manual Calls Page */}
        {activePage === 'manualCalls' && (
        <div className="p-6 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 gap-6">
            {/* Manual Calls Header */}
            <div className="glassmorphic-strong rounded-xl p-6 border border-gray-800">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <PhoneCall className="w-6 h-6 text-green-400" />
                  <h2 className="text-2xl font-bold text-white">Manual Calls</h2>
                </div>
                {isAdminLoggedIn && (
                  <button
                    onClick={() => setShowAddCallModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-400 text-black rounded-lg hover:bg-green-500 transition-colors font-semibold"
                  >
                    <Plus className="w-5 h-5" />
                    Add Call
                  </button>
                )}
              </div>

              {/* Call Type Toggle */}
              <div className="flex items-center gap-4 mb-6">
                <button
                  onClick={() => setCallsType('spot')}
                  className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                    callsType === 'spot'
                      ? 'bg-green-400 text-black'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  Spot
                </button>
                <button
                  onClick={() => setCallsType('futures')}
                  className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                    callsType === 'futures'
                      ? 'bg-green-400 text-black'
                      : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
                >
                  Futures
                </button>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-6 border-b border-gray-700">
                {(['all', 'pins', 'scalp', 'hold'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setCallsFilter(filter)}
                    className={`pb-3 font-semibold uppercase text-sm transition-colors ${
                      callsFilter === filter
                        ? 'text-white border-b-2 border-green-400'
                        : 'text-gray-400 hover:text-gray-300'
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>

            {/* Manual Calls Grid */}
            <div className="grid grid-cols-1 gap-4">
              {manualCalls
                .filter(call => call.call_type === callsType)
                .filter(call => {
                  if (callsFilter === 'all') return true;
                  if (callsFilter === 'pins') return call.is_pinned;
                  return call.category === callsFilter;
                })
                .map((call) => (
                  <div
                    key={call.id}
                    className="glassmorphic-strong rounded-xl p-5 border border-gray-700 hover:border-green-400/30 transition-colors"
                  >
                    {/* Call Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <Clock className="w-5 h-5 text-gray-400" />
                        <div>
                          <h3 className="text-xl font-bold text-white">{call.coin_symbol}</h3>
                          <p className="text-sm text-gray-400">
                            {new Date(call.created_at).toLocaleDateString()} at{' '}
                            {new Date(call.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteCall(call.id)}
                        className="text-gray-400 hover:text-red-400 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Risk Level and Entry/Stop */}
                    <div className="flex items-center gap-3 mb-4">
                      <span
                        className={`px-3 py-1 rounded text-xs font-semibold ${
                          call.risk_level === 'high risk'
                            ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                            : call.risk_level === 'medium risk'
                            ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                            : 'bg-green-500/20 text-green-400 border border-green-500/30'
                        }`}
                      >
                        {call.risk_level}
                      </span>
                      <span className="px-3 py-1 rounded text-xs font-semibold bg-green-500/20 text-green-400 border border-green-500/30">
                        Entry {call.entry_price}
                      </span>
                      <span className="px-3 py-1 rounded text-xs font-semibold bg-pink-500/20 text-pink-400 border border-pink-500/30">
                        Stop {call.stop_loss}
                      </span>
                    </div>

                    {/* Current Price (Expandable) */}
                    <div className="mb-4">
                      <button
                        onClick={() => setExpandedCallId(expandedCallId === call.id ? null : call.id)}
                        className="w-full p-3 bg-gray-800/50 rounded-lg flex items-center justify-between hover:bg-gray-800/70 transition-colors"
                      >
                        <span className="text-gray-400 text-sm">Current price</span>
                        <div className="flex items-center gap-3">
                          {call.current_price && (
                            <span className="text-white font-mono text-sm">
                              ${call.current_price.toFixed(2)}
                            </span>
                          )}
                          {expandedCallId === call.id ? (
                            <ChevronUp className="w-5 h-5 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                      </button>
                      {expandedCallId === call.id && call.current_price && (
                        <div className="mt-2 p-3 bg-gray-800/30 rounded-lg">
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="text-gray-400">Entry Price:</span>
                              <span className="text-white font-mono">${call.entry_price}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-gray-400">Current Price:</span>
                              <span className="text-white font-mono">${call.current_price.toFixed(2)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-gray-400">Change:</span>
                              <span className={`font-semibold ${
                                call.current_price >= call.entry_price ? 'text-green-400' : 'text-red-400'
                              }`}>
                                {((call.current_price - call.entry_price) / call.entry_price * 100).toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Targets */}
                    <div className="space-y-2">
                      {call.targets.map((target, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg"
                        >
                          <span className="text-gray-400 text-sm">Target {index + 1}</span>
                          <div className="flex items-center gap-4">
                            <span className="text-white font-mono">{target.price}+</span>
                            <span className="text-gray-400">{target.percentage}%</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-700">
                      <button className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                        <Target className="w-5 h-5" />
                        <span className="text-sm">Analysis</span>
                      </button>
                      <button
                        onClick={() => {
                          const symbol = call.coin_symbol.toUpperCase();
                          const tradingViewUrl = `https://www.tradingview.com/chart/?symbol=BINANCE:${symbol}USDT`;
                          window.open(tradingViewUrl, '_blank');
                        }}
                        className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        <TrendingUp className="w-5 h-5" />
                        <span className="text-sm">Chart</span>
                      </button>
                      <button
                        onClick={async () => {
                          const { error } = await supabase
                            .from('manual_calls')
                            .update({ is_pinned: !call.is_pinned })
                            .eq('id', call.id);
                          if (!error) fetchManualCalls();
                        }}
                        className="flex items-center gap-2 text-gray-400 hover:text-green-400 transition-colors"
                      >
                        <Pin className={`w-5 h-5 ${call.is_pinned ? 'fill-green-400 text-green-400' : ''}`} />
                        <span className="text-sm">Pin</span>
                      </button>
                    </div>
                  </div>
                ))}

              {manualCalls.filter(call => call.call_type === callsType).length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <PhoneCall className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No {callsType} calls yet. Click "Add Call" to create one.</p>
                </div>
              )}
            </div>
          </div>
        </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 glassmorphic-strong border-t border-gray-800 flex items-center justify-around py-3">
        <button
          onClick={() => setActivePage('dashboard')}
          className={`flex flex-col items-center gap-1 ${
            activePage === 'dashboard' ? 'text-green-400' : 'text-gray-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-xs">Home</span>
        </button>
        <button
          onClick={() => setActivePage('movers')}
          className={`flex flex-col items-center gap-1 ${
            activePage === 'movers' ? 'text-green-400' : 'text-gray-400'
          }`}
        >
          <TrendingUp className="w-5 h-5" />
          <span className="text-xs">Movers</span>
        </button>
        <button
          onClick={() => setActivePage('trending')}
          className={`flex flex-col items-center gap-1 ${
            activePage === 'trending' ? 'text-green-400' : 'text-gray-400'
          }`}
        >
          <Flame className="w-5 h-5" />
          <span className="text-xs">Trending</span>
        </button>
        <button
          onClick={() => setActivePage('manualCalls')}
          className={`flex flex-col items-center gap-1 ${
            activePage === 'manualCalls' ? 'text-green-400' : 'text-gray-400'
          }`}
        >
          <PhoneCall className="w-5 h-5" />
          <span className="text-xs">Calls</span>
        </button>
        <button
          onClick={() => setActivePage('kolIndex')}
          className={`flex flex-col items-center gap-1 ${
            activePage === 'kolIndex' ? 'text-green-400' : 'text-gray-400'
          }`}
        >
          <Award className="w-5 h-5" />
          <span className="text-xs">KOLs</span>
        </button>
        <button
          onClick={() => setActivePage('settings')}
          className={`flex flex-col items-center gap-1 ${
            activePage === 'settings' ? 'text-green-400' : 'text-gray-400'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-xs">Settings</span>
        </button>
      </nav>

      {/* Login Modal */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* KOL Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="glassmorphic-strong rounded-2xl p-6 border border-gray-700 max-w-lg w-full">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Request KOL Tracking</h2>
                <p className="text-sm text-gray-400 mt-1">Submit a request to track @{requestFormData.account_handle}</p>
              </div>
              <button
                onClick={() => {
                  setShowRequestModal(false);
                  setRequestFormData({
                    account_handle: '',
                    requester_name: '',
                    requester_email: '',
                    reason: ''
                  });
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  X Username
                </label>
                <input
                  type="text"
                  value={requestFormData.account_handle}
                  readOnly
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Your Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={requestFormData.requester_name}
                  onChange={(e) => setRequestFormData({ ...requestFormData, requester_name: e.target.value })}
                  required
                  placeholder="John Doe"
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Your Email <span className="text-red-400">*</span>
                </label>
                <input
                  type="email"
                  value={requestFormData.requester_email}
                  onChange={(e) => setRequestFormData({ ...requestFormData, requester_email: e.target.value })}
                  required
                  placeholder="john@example.com"
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400"
                />
                <p className="text-xs text-gray-500 mt-1">We'll notify you when this KOL is added</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Why should we track this KOL? (Optional)
                </label>
                <textarea
                  value={requestFormData.reason}
                  onChange={(e) => setRequestFormData({ ...requestFormData, reason: e.target.value })}
                  maxLength={500}
                  rows={3}
                  placeholder="e.g., They have accurate crypto predictions, large following, etc."
                  className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400 resize-none"
                />
                <p className="text-xs text-gray-500 mt-1">{requestFormData.reason.length}/500 characters</p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowRequestModal(false);
                    setRequestFormData({
                      account_handle: '',
                      requester_name: '',
                      requester_email: '',
                      reason: ''
                    });
                  }}
                  className="flex-1 px-4 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 bg-yellow-400 text-black rounded-lg hover:bg-yellow-500 transition-colors font-semibold"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Call Modal */}
      {showAddCallModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="glassmorphic-strong rounded-2xl p-6 border border-gray-700 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Add Manual Call</h2>
              <button
                onClick={() => setShowAddCallModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);

                const targets: Target[] = [];
                let targetIndex = 1;
                while (formData.get(`target${targetIndex}_price`)) {
                  targets.push({
                    price: parseFloat(formData.get(`target${targetIndex}_price`) as string),
                    percentage: parseFloat(formData.get(`target${targetIndex}_percentage`) as string)
                  });
                  targetIndex++;
                }

                const newCall = {
                  coin_symbol: (formData.get('coin_symbol') as string).toUpperCase(),
                  coin_name: formData.get('coin_name') as string,
                  call_type: formData.get('call_type') as 'spot' | 'futures',
                  risk_level: formData.get('risk_level') as 'high risk' | 'medium risk' | 'low risk',
                  entry_price: parseFloat(formData.get('entry_price') as string),
                  stop_loss: parseFloat(formData.get('stop_loss') as string),
                  targets,
                  category: formData.get('category') as 'all' | 'pins' | 'scalp' | 'hold',
                  leverage: formData.get('leverage') as string || null,
                  is_pinned: false,
                  status: 'active' as const,
                  current_price: null
                };

                const { error } = await supabase.from('manual_calls').insert([newCall]);

                if (!error) {
                  await fetchManualCalls();
                  setShowAddCallModal(false);
                  e.currentTarget.reset();
                } else {
                  console.error('Failed to add call:', error);
                }
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Coin Symbol
                  </label>
                  <input
                    type="text"
                    name="coin_symbol"
                    required
                    placeholder="BTC"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Coin Name
                  </label>
                  <input
                    type="text"
                    name="coin_name"
                    required
                    placeholder="Bitcoin"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Call Type
                  </label>
                  <select
                    name="call_type"
                    required
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-green-400"
                  >
                    <option value="spot">Spot</option>
                    <option value="futures">Futures</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Risk Level
                  </label>
                  <select
                    name="risk_level"
                    required
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-green-400"
                  >
                    <option value="low risk">Low Risk</option>
                    <option value="medium risk">Medium Risk</option>
                    <option value="high risk">High Risk</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Entry Price
                  </label>
                  <input
                    type="number"
                    name="entry_price"
                    required
                    step="0.00000001"
                    placeholder="2.7"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Stop Loss
                  </label>
                  <input
                    type="number"
                    name="stop_loss"
                    required
                    step="0.00000001"
                    placeholder="2.4"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Category
                  </label>
                  <select
                    name="category"
                    required
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-green-400"
                  >
                    <option value="all">All</option>
                    <option value="scalp">Scalp</option>
                    <option value="hold">Hold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Leverage (Optional)
                  </label>
                  <input
                    type="text"
                    name="leverage"
                    placeholder="10x"
                    className="w-full px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-gray-300">
                  Targets
                </label>
                {[1, 2, 3].map((num) => (
                  <div key={num} className="grid grid-cols-2 gap-4">
                    <input
                      type="number"
                      name={`target${num}_price`}
                      step="0.00000001"
                      placeholder={`Target ${num} Price`}
                      className="px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
                    />
                    <input
                      type="number"
                      name={`target${num}_percentage`}
                      step="0.01"
                      placeholder={`Percentage`}
                      className="px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-400"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddCallModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-green-400 text-black rounded-lg hover:bg-green-500 transition-colors font-semibold"
                >
                  Add Call
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
