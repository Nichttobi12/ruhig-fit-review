import {headers} from 'next/headers';
import {LanguageProvider,LanguageSwitch} from './i18n/language';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import './template-editor.css';
import './app-experience.css';
import './mobile-app.css';
import './training-comfort.css';
import './platform-design.css';
import './brand-logo.css';
import './settings-panel.css';
import './original-exercise-media.css';
import './egym-mode-picker.css';
import './session-recap.css';
import './training-entry-comfort.css';
import './training-editors.css';
import './demo.css';
import './progression-feedback.css';
import './training-planner.css';
import './friend-connections.css';
import './beta.css';
import './desktop-layout.css';
import './training-focus.css';
import './beginner-guide.css';
import './home-training.css';
import {AppExperience} from './app-experience';
const baseMetadata: Metadata = {title:'Ruhig Fit · Dein Rhythmus',description:'Ein ruhiger Begleiter für dein Training.',manifest:'/manifest.json',icons:{icon:'/favicon.svg',apple:'/icons/apple-touch-icon.png'},appleWebApp:{capable:true,title:'Ruhig Fit',statusBarStyle:'default'}};
export async function generateMetadata():Promise<Metadata>{const en=(await headers()).get('x-ruhigfit-language')==='en';return {...baseMetadata,...(en?{title:'Ruhig Fit · Your rhythm',description:'A calm companion for your training.'}:{})};}
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',interactiveWidget:'resizes-content',themeColor:[{media:'(prefers-color-scheme: light)',color:'#f3f5f8'},{media:'(prefers-color-scheme: dark)',color:'#111923'}]};
export default async function RootLayout({children}:{children:React.ReactNode}){const lang=(await headers()).get('x-ruhigfit-language')==='en'?'en':'de';return <html lang={lang}><body><LanguageProvider initial={lang}><LanguageSwitch/><AppExperience/>{children}</LanguageProvider></body></html>}

import './planning-workspace.css';

import './training-flexibility.css';

import './usability-refinement.css';
