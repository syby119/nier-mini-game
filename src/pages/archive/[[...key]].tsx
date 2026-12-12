import { listRankings } from '@/server/playerSaves'
import { PixelArtUser } from '@/shared/ui/PixelArtUser'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import type { GetServerSideProps } from 'next'
import Head from 'next/head'
import { timingSafeEqual } from 'node:crypto'
import styles from './Rankings.module.css'

type Props = { rankings: Awaited<ReturnType<typeof listRankings>> }

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, res }) => {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')

  const { env } = await getCloudflareContext({ async: true })
  const segments = params?.key
  if (!env.LEADERBOARD_KEY || !Array.isArray(segments) || segments.length !== 1) return { notFound: true }
  const expected = Buffer.from(env.LEADERBOARD_KEY)
  const supplied = Buffer.from(segments[0])
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return { notFound: true }

  return { props: { rankings: await listRankings(env.DB) } }
}

export default function Rankings({ rankings }: Props) {
  const numbers = new Intl.NumberFormat('zh-HK')
  return <>
    <Head><title>成績排行榜 · NieR:Automata</title></Head>
    <main lang="zh-HK" className={styles.page}>
      <section className={styles.panel} aria-labelledby="rankings-title">
        <h1 id="rankings-title">成績排行榜</h1>
        {rankings.length ? <table aria-labelledby="rankings-title">
          <thead><tr><th scope="col">名次</th><th scope="col">玩家</th><th scope="col">分數</th></tr></thead>
          <tbody>{rankings.map(({ name, score }, index) => <tr key={index}>
            <td>{numbers.format(index + 1)}</td>
            <td><span className={styles.player}><PixelArtUser />{name}</span></td>
            <td>{numbers.format(score)}</td>
          </tr>)}</tbody>
        </table> : <p>尚無上榜成績。</p>}
      </section>
    </main>
  </>
}
