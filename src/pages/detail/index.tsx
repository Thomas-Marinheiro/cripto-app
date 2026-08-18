import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CoinProps, fetchWithRetry } from '../home'
import styles from './detail.module.css'

export function Detail() {
  const { cripto } = useParams();

  const [coin, setCoin] = useState<CoinProps>()
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function getCoin(){
      try{
        const response = await fetchWithRetry(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${cripto}&per_page=1`)
        const data: CoinProps[] = await response.json();

        if(!data || data.length === 0){
          setNotFound(true);
          setLoading(false);
          return;
        }

        const price = Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD"
        })
  
        const priceCompact = Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          notation: "compact"
        })

        const item = data[0];

        const resultData = {
          ...item,
          formatedPrice: price.format(item.current_price),
          formatedMarket: priceCompact.format(item.market_cap),
          formatedVolume: priceCompact.format(item.total_volume)
        }

        setCoin(resultData)
        setLoading(false);


      }catch(err){
        console.log(err);
        setNotFound(true);
        setLoading(false);
      } 
    }

    getCoin();
  }, [cripto]) 


  if(loading){
    return(
      <div className={styles.container}>
        <h4 className={styles.center}>Carregando detalhes...</h4>
      </div>
    )
  }

  if(notFound || !coin){
    return(
      <div className={styles.container}>
        <h4 className={styles.center}>Moeda "{cripto}" não encontrada.</h4>
        <div className={styles.center}>
          <Link to="/" style={{ color: "#12f98a" }}>Voltar para o início</Link>
        </div>
      </div>
    )
  }


  return (
    <div className={styles.container}>
      <h1 className={styles.center}>{coin?.name}</h1>

      <section className={styles.content}>
        <img
          src={coin?.image}
          alt="Logo da moeda"
          className={styles.logo}
        />
        <h1>{coin?.name} | {coin?.symbol.toUpperCase()}</h1>

        <p><strong>Preço: </strong>{coin?.formatedPrice}</p>

        <a>
          <strong>Mercado: </strong>{coin?.formatedMarket}
        </a>

        <a>
          <strong>Volume: </strong>{coin?.formatedVolume}
        </a>

        <a>
          <strong>Mudança 24h: </strong><span className={coin?.price_change_percentage_24h > 0 ? styles.protift : styles.loss} >{coin?.price_change_percentage_24h.toFixed(3)}%</span>
        </a>


      </section>

    </div>
  )
}