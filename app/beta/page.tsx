import {headers} from 'next/headers';
import {Localized} from '../i18n/language';
import type {Metadata} from 'next';
import BetaPage from './beta-page';
export async function generateMetadata():Promise<Metadata>{const en=(await headers()).get('x-ruhigfit-language')==='en';return {title:en?'Ruhig Fit · Build your strength.':'Ruhig Fit · Mach dich stärker.',description:en?'Log strength workouts and build Pilates, yoga and home sessions around your time, experience and equipment. Try the free beta.':'Krafttraining festhalten und Pilates, Yoga und Heimtraining passend zu Zeit, Erfahrung und Ausrüstung planen. Teste die kostenlose Beta.',referrer:'no-referrer'};}
export default function Page(){return <Localized><BetaPage/></Localized>}
