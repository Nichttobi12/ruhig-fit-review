import {Localized} from '../i18n/language';
import Fitness from '../fitness';
export const metadata={title:'Demo · Ruhig Fit',robots:{index:false,follow:false}};
export default function Demo(){return <Localized><Fitness userId="demo-local" userName="Demo" demo/></Localized>;}
