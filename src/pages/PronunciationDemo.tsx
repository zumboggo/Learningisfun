import {useParams,Link} from 'react-router-dom';
import rows from '@/data/pronunciation-demo.json';
import {csvMedia} from '@/services/card-media';
import {FlashcardReviewPage} from './FlashcardReviewPage';
const decks=Object.fromEntries(Object.entries(rows).map(([locale,rows])=>[locale,rows.map((row,i)=>({
  $id:locale+'-'+i,deckId:'sample-'+locale,front:row.word,back:row.meaning,languageMedia:JSON.stringify(csvMedia(row)),frontMarkdown:'',backMarkdown:'',hint:'',tags:[],createdAt:'',sortOrder:i,
}))]));
export default function PronunciationDemo(){
  const {locale}=useParams(),lang=locale==='en'?'en':'zh';
  return <main className="demo-study"><FlashcardReviewPage key={lang} demo={{cards:decks[lang],title:lang==='zh'?'Everyday Mandarin':'Words for English class'}}/><footer><Link to={'/practice/pronunciation/'+(lang==='zh'?'en':'zh')}>{lang==='zh'?'Try the English deck':'Try the Mandarin deck'}</Link> · <a download href={import.meta.env.BASE_URL+'pronunciation/v1/'+lang+'-deck.csv'}>Download this deck as CSV</a></footer></main>;
}
