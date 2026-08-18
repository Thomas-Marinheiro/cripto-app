import { useState , FormEvent, useEffect } from 'react'
import styles from './home.module.css'
import { BsSearch } from  'react-icons/bs'
import { Link, useNavigate } from 'react-router-dom'

export interface CoinProps{
  id: string;
  name: string;
  symbol: string;
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  price_change_percentage_24h: number;
  formatedPrice?: string;
  formatedMarket?: string;
  formatedVolume?: string;
}

interface CoinListItem{
  id: string;
  name: string;
  symbol: string;
}

export async function fetchWithRetry(url: string, retries = 3): Promise<Response> {
  let attempt = 0;

  while (true) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
      if (response.status === 429 && attempt < retries) {
        attempt++;
        await new Promise(r => setTimeout(r, 2000 * attempt));
        continue;
      }
      throw new Error(`Erro na API: ${response.status}`);
    } catch (err) {
      if (err instanceof TypeError && attempt < retries) {
        attempt++;
        await new Promise(r => setTimeout(r, 2000 * attempt));
        continue;
      }
      throw err;
    }
  }
}

const COINS_CACHE_KEY = "cripto_coins_cache";
const MARKETS_URL = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1";
const SEARCH_URL = "https://api.coingecko.com/api/v3/search?query=";

function formatCoins(data: CoinProps[]): CoinProps[] {
  const price = Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  })

  const priceCompact = Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact"
  })

  return data.map((item) => ({
    ...item,
    formatedPrice: price.format(item.current_price),
    formatedMarket: priceCompact.format(item.market_cap),
    formatedVolume: priceCompact.format(item.total_volume)
  }))
}

export function Home() {
  const [input, setInput] = useState("")
  const [coins, setCoins] = useState<CoinProps[]>([]);
  const [visibleCount, setVisibleCount] = useState(10);
  const [error, setError] = useState("");
  const [searching, setSearching] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    getData();
  }, [])

  async function getData(){
    setError("")

    const cached = localStorage.getItem(COINS_CACHE_KEY);
    if(cached){
      try {
        const parsed = JSON.parse(cached) as CoinProps[];
        if(parsed.length > 0) setCoins(formatCoins(parsed));
      } catch {}
    }

    try {
      const response = await fetchWithRetry(MARKETS_URL)
      const data: CoinProps[] = await response.json();
      localStorage.setItem(COINS_CACHE_KEY, JSON.stringify(data));
      setCoins(formatCoins(data));
    } catch (err) {
      console.log(err);
      if(!localStorage.getItem(COINS_CACHE_KEY)){
        setError(`Não foi possível carregar os dados da API (${(err as Error).message}).`);
      }
    }

  }

  async function handleSubmit(e: FormEvent){
    e.preventDefault();

    if(input === "") return;

    setError("");
    setSearching(true);

    const term = input.trim().toLowerCase();

    const findCoin = (list: Array<{id: string; name: string; symbol: string}>, term: string) => {
      const byId = list.find((item) => item.id.toLowerCase() === term);
      if(byId) return byId;

      const byName = list.find((item) => item.name.toLowerCase() === term);
      if(byName) return byName;

      const bySymbol = list.find((item) => item.symbol.toLowerCase() === term);
      if(bySymbol) return bySymbol;

      return list.find((item) =>
        item.id.toLowerCase().startsWith(term) ||
        item.name.toLowerCase().startsWith(term) ||
        item.symbol.toLowerCase().startsWith(term)
      );
    };

    const localCoin = findCoin(coins, term);
    if(localCoin){
      setSearching(false);
      navigate(`/detail/${localCoin.id}`)
      return;
    }

    try {
      const response = await fetchWithRetry(`${SEARCH_URL}${encodeURIComponent(input.trim())}`)
      const data: { coins: CoinListItem[] } = await response.json();

      if(data.coins && data.coins.length > 0){
        navigate(`/detail/${data.coins[0].id}`)
      }else{
        setError(`Moeda "${input}" não encontrada.`)
      }
    } catch (err) {
      console.log(err);
      setError(`Não foi possível buscar a moeda (${(err as Error).message}).`)
    } finally {
      setSearching(false);
    }
  }

  function handleGetMore(){
    setVisibleCount(visibleCount + 10)
  }

  return (
    <main className={styles.container}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <input 
          type="text"
          placeholder="Digite o nome da moeda... EX bitcoin"
          value={input}
          onChange={ (e) => setInput(e.target.value) }
        />
        <button type="submit">
          <BsSearch size={30} color="#FFF" />
        </button>
      </form>

      {searching && <p style={{ color: "#FFF", textAlign: "center", margin: "10px 0" }}>Buscando...</p>}

      {error && (
        <div style={{ textAlign: "center", margin: "20px 0" }}>
          <p style={{ color: "#f91257" }}>{error}</p>
          <button
            className={styles.buttonMore}
            onClick={getData}
            style={{ marginTop: "10px" }}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <table>
        <thead>
          <tr>
            <th scope="col">Moeda</th>
            <th scope="col">Valor mercado</th>
            <th scope="col">Preço</th>
            <th scope="col">Volume</th>
            <th scope="col">Mudança 24h</th>
          </tr>
        </thead>

        <tbody id="tbody">

          {coins.length > 0 && coins.slice(0, visibleCount).map((item) => (
            <tr className={styles.tr} key={item.id}>

              <td className={styles.tdLabel} data-label="Moeda">
                <div className={styles.name}>
                  <img
                    className={styles.logo}
                    alt="Logo Cripto"
                    src={item.image}
                  />
                  
                  <Link to={`/detail/${item.id}`}>
                    <span>{item.name}</span> | {item.symbol.toUpperCase()}
                  </Link>
                </div>
              </td>
  
              <td className={styles.tdLabel} data-label="Valor mercado">
                {item.formatedMarket}
              </td>
  
              <td className={styles.tdLabel} data-label="Preço">
                {item.formatedPrice}
              </td>
  
              <td className={styles.tdLabel} data-label="Volume">
                {item.formatedVolume}
              </td>
  
              <td className={item.price_change_percentage_24h > 0 ? styles.tdProfit : styles.tdLoss} data-label="Mudança 24h">
                <span>{item.price_change_percentage_24h.toFixed(3)}%</span>
              </td>
  
            </tr>
          ))}

        </tbody>
      </table>

      {visibleCount < coins.length && (
        <button className={styles.buttonMore} onClick={handleGetMore}>
          Carregar mais
        </button>
      )}

    </main>
  )
}
