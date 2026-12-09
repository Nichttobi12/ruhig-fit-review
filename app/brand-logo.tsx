import {Localized} from './i18n/language';
/** Shared vector identity: a rising rhythm mark and a quiet, compact wordmark. */
export function BrandLogo({className=''}:{className?:string}){
 return <Localized><span className={`rf-logo ${className}`} role="img" aria-label="Ruhig Fit" data-user-text>
  <svg className="rf-logo-symbol" viewBox="0 0 48 48" fill="none" aria-hidden="true">
   <rect className="rf-logo-tile" x="1" y="1" width="46" height="46" rx="15"/>
   <path d="M12 31V23a7 7 0 0 1 7-7h2M25 32V20a7 7 0 0 1 7-7h4M25 24h9" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
   <path d="M12 35h6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity=".55"/>
  </svg>
  <span className="rf-logo-word" aria-hidden="true">ruhig<span>fit</span></span>
 </span></Localized>;
}
