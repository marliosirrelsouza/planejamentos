import { useStore } from '../lib/store';
import { PageHead, Empty } from '../components/common';
import { ActCard } from '../components/ActCard';
import { ActUIProvider } from '../components/ActUI';
import { actOf } from '../lib/domain';
export default function Favoritos() {
  const { db } = useStore(); const l = db.favoritos.map(i => actOf(db, i)).filter(Boolean);
  return (<ActUIProvider><PageHead title="Favoritos" sub="Suas atividades preferidas, sempre à mão." />
    {l.length ? <div className="grid g3">{l.map(a => a && <ActCard key={a.id} a={a} />)}</div> : <Empty>Você ainda não marcou favoritos. Abra o banco de atividades e toque na estrela.</Empty>}</ActUIProvider>);
}
