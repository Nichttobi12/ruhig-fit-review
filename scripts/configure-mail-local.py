#!/usr/bin/env python3
"""User-run local SMTP setup. No password is printed or committed."""
import getpass,os,secrets,shlex,smtplib,ssl
from pathlib import Path
print('Ruhig Fit · iCloud-Mail vorbereiten. Bitte ein Apple App-Passwort verwenden, nicht dein Apple-Anmeldepasswort.')
user=input('Vollständige iCloud-Mail-Adresse für die SMTP-Anmeldung: ').strip()
if '@' not in user or any(c in user for c in '\r\n'):raise SystemExit('E-Mail-Adresse prüfen.')
password=getpass.getpass('Apple App-Passwort (unsichtbar): ')
if not password or any(c in password for c in '\r\n'):raise SystemExit('Kein gültiges App-Passwort eingegeben.')
try:
 with smtplib.SMTP('smtp.mail.me.com',587,timeout=20) as smtp:
  smtp.ehlo();smtp.starttls(context=ssl.create_default_context());smtp.ehlo();smtp.login(user,password)
  if input('Eine Testnachricht von ruhigfit@hellbyte.de an ruhigfit@hellbyte.de senden? [j/N]: ').strip().lower()=='j':
   from email.message import EmailMessage
   message=EmailMessage();message['From']='Ruhig Fit <ruhigfit@hellbyte.de>';message['To']='ruhigfit@hellbyte.de';message['Reply-To']='support@hellbyte.de';message['Subject']='Ruhig Fit · Mail-Test';message.set_content('Das ist die von dir angeforderte Testnachricht. Bitte prüfe Absender, Antwortadresse und Spam-Ordner.');smtp.send_message(message)
except Exception:
 raise SystemExit('SMTP-Anmeldung oder Versand fehlgeschlagen. Es wurde keine Konfiguration gespeichert. Bitte iCloud-Adresse, App-Passwort und Domain-Absender prüfen.')
out=Path('/Users/tobiashellwig/Documents/Codex/2026-10-27/analyse-die-datei-da-wollen-wir/work/private-mail.env')
values={'SMTP_HOST':'smtp.mail.me.com','SMTP_PORT':'587','SMTP_USER':user,'SMTP_PASS':password,'SMTP_FROM_EMAIL':'ruhigfit@hellbyte.de','ACCOUNT_MAIL_ENABLED':'true','BETA_PUBLIC_READY':'false','ACCOUNT_ACTION_SECRET':secrets.token_urlsafe(48)}
fd=os.open(out,os.O_WRONLY|os.O_CREAT|os.O_TRUNC|os.O_NOFOLLOW,0o600)
os.fchmod(fd,0o600)
with os.fdopen(fd,'w') as f:f.write('\n'.join(k+'='+shlex.quote(v) for k,v in values.items())+'\n')
os.chmod(out,0o600)
print('SMTP-Anmeldung erfolgreich. Vertrauliche Konfiguration nur lokal gespeichert. Die öffentliche Registrierung bleibt gesperrt.')
print('Bitte diese Datei und das App-Passwort nicht in den Chat kopieren. Gib Codex nur Bescheid, dass die Einrichtung fertig ist.')
input('Enter zum Schließen.')
