/* French for the page's own words. The explorer page and the views built on it write their labels in English;
   when French is chosen on the sign-in page (fp.lang, read through T) every label, button, heading, hint and
   tooltip is put into French as it reaches the page. Only the site's own words are listed here: names, places,
   records and the long narrative written in English stay as they are. Needs FPStore from pov.js. */
;(()=>{
  if(typeof FPStore==='undefined'||FPStore.get('fp.lang')!=='fr')return;
  document.documentElement.lang='fr';
  /* whole labels */
  const W={
    /* header and tabs */
    'Family':'Famille','Explained':'Expliquée','Journeys':'Voyages','DNA':'ADN','Ask':'Demander','Stories':'Histoires',
    'Map':'Carte','Family tree':'Arbre','Whole family':'Toute la famille','Voyages':'Voyages','Places':'Lieux','Characters':'Personnages',
    'Origins':'Origines','Timeline':'Chronologie','One at a time':'Une à une','Star map':'Carte du ciel','Old map':'Carte ancienne','Clean':'Épuré',
    'Views':'Vues','Within this section':'Dans cette section','How the map is drawn':'Style de la carte',
    'Find anyone, or ask a question':"Cherchez quelqu'un, ou posez une question",'Speak your question':'Dites votre question','Read answers aloud':'Lire les réponses à voix haute',
    /* the star map */
    'Every light is a person. Drag to move, scroll to zoom, tap to open.':'Chaque lumière est une personne. Faites glisser pour bouger, défilez pour zoomer, touchez pour ouvrir.',
    'Everyone':'Tout le monde','Me':'Moi','Zoom in':'Zoomer','Zoom out':'Dézoomer','relatives':'parents','relatives (zoom in)':'parents (zoomez)','Relatives':'Parents',
    'Network of ancestors. Use the search box or the dossier links to move through it.':'Réseau des ancêtres. Utilisez la recherche ou les liens de la fiche pour vous y déplacer.',
    'Opens after signing in':"S'ouvre après connexion",'sign-in':'connexion','You':'Vous',
    /* the person panel */
    'Life':'Vie','Family ':'Famille','Full name':'Nom complet','Died at':'Mort à','Father line':'Lignée paternelle','Mother line':'Lignée maternelle',
    'B4c1b2a2, island Southeast Asia':"B4c1b2a2, Asie du Sud-Est insulaire",'R-S190, the Little Scottish Cluster':'R-S190, le « Little Scottish Cluster »',
    'Ancestry, from DNA and records':"Origines, d'après l'ADN et les archives",'Ancestry, from the family tree':"Origines, d'après l'arbre familial",
    'Ancestry, from DNA':"Origines, d'après l'ADN",'Best estimate':'Meilleure estimation','23andMe report':'Rapport 23andMe','Smaller shares':'Parts plus petites',
    'The four families':'Les quatre familles','The world they lived through':'Le monde qu’ils ont traversé','Where to stand today':'Où se tenir aujourd’hui',
    'Their child in your line':'Leur enfant dans votre lignée','Brothers, sisters and cousins':'Frères, sœurs et cousins','Notable kin':'Parents notables',
    'In the records':'Dans les archives','Relative':'Parent','Follow the journey':'Suivre le voyage','Read aloud':'Lire à voix haute','Stop':'Arrêter',
    'Arms.':'Armes.','Read more':'Lire la suite','Motto.':'Devise.','Sources and evidence':'Sources et preuves','Living':'En vie','Details':'Détails',
    'How are we related?':'Quel est notre lien ?','Add or correct':'Ajouter ou corriger','Share card':'Carte à partager','Copy link':'Copier le lien',
    'Profile':'Profil','Father':'Père','Mother':'Mère','Child':'Enfant','Born':'Naissance','Died':'Décès','Married':'Mariage','Story':'Histoire','Voyage':'Voyage',
    /* sources */
    'Family trees':'Arbres familiaux','Notices in the press':'Avis dans la presse','Other records':'Autres archives','Books':'Livres','Church records':'Registres paroissiaux',
    'Civil records':"Registres d'état civil",'Census':'Recensements','Graves':'Tombes','Passenger lists':'Listes de passagers','Military records':'Archives militaires',
    'DNA':'ADN','Photos':'Photos','Letters':'Lettres','Wills and land':'Testaments et terres','Newspapers':'Journaux','Indexes':'Index','Other members’ trees on Ancestry':'Arbres d’autres membres sur Ancestry',
    "Other members' trees on Ancestry":"Arbres d'autres membres sur Ancestry",'23andMe DNA test':'Test ADN 23andMe',
    /* family tree */
    'His parents':'Ses parents','Her parents':'Ses parents','Your brother':'Votre frère','Your sister':'Votre sœur','Find anyone':"Cherchez quelqu'un",
    'Find anyone by name':"Cherchez quelqu'un par son nom",'Close':'Fermer',
    /* whole family */
    'By branch':'Par branche','By closeness':'Par proximité','Your brothers and sisters':'Vos frères et sœurs','Direct ancestors in this family':'Ancêtres directs dans cette famille',
    'Find anyone in the family':"Cherchez quelqu'un dans la famille",'Group by':'Regrouper par',
    /* voyages and places */
    'Four centuries of crossings':'Quatre siècles de traversées','Drag the globe. Press Play, or pick any crossing.':'Faites tourner le globe. Appuyez sur Lecture, ou choisissez une traversée.',
    'All':'Tous','Play':'Lecture','Pause':'Pause','Globe of family journeys':'Globe des voyages de la famille','Journeys in date order':'Voyages par date',
    'Time ribbon of journeys':'Ruban chronologique des voyages','Previous journey':'Voyage précédent','Next journey':'Voyage suivant','Playback speed':'Vitesse de lecture','Year':'Année',
    'A Chart of the Family':'Carte de la famille','its homes and its voyages, from the year 1570':'ses demeures et ses voyages, depuis l’an 1570','Whole map':'Toute la carte',
    'People':'Personnes','Where the family lived and sailed':'Où la famille a vécu et navigué',
    'Choose a voyage or a place, or touch a mark on the chart. Scroll to draw nearer; drag to move.':'Choisissez un voyage ou un lieu, ou touchez une marque sur la carte. Défilez pour vous approcher ; faites glisser pour bouger.',
    'The 1600s':'Le XVIIe siècle','The 1700s':'Le XVIIIe siècle','The 1800s':'Le XIXe siècle','The 1900s':'Le XXe siècle','Other journeys':'Autres voyages',
    "A chart of the family's places and voyages":'Carte des lieux et des voyages de la famille','Play the voyages in order':'Jouer les voyages dans l’ordre',
    'Draw nearer':'Approcher','Draw back':'Reculer','Register':'Registre','Find a name or a place':'Cherchez un nom ou un lieu',
    'The churches, houses, estates and shores of your family, and what you would find there now.':'Les églises, maisons, domaines et rivages de votre famille, et ce que vous y trouveriez aujourd’hui.',
    'Everywhere':'Partout','Heritage journey: Mauritius and Réunion':'Voyage aux sources : Maurice et La Réunion','Heritage journey: South-west France':'Voyage aux sources : le Sud-Ouest de la France',
    'Heritage journey: Virginia to Missouri':'Voyage aux sources : de la Virginie au Missouri','Heritage journey: Slovakia':'Voyage aux sources : la Slovaquie',
    /* stories, characters, origins */
    'The family, in order':'La famille, dans l’ordre','Every story we hold, from the first recorded year to the last.':'Toutes nos histoires, de la première année connue à la dernière.',
    'Characters and houses':'Personnages et maisons','The people in your family with the most to tell, and the houses they belonged to.':'Les membres de votre famille qui ont le plus à raconter, et les maisons auxquelles ils appartenaient.',
    'Houses':'Maisons','Officers':'Officiers','Scholars':'Savants','Planters':'Planteurs','Merchants':'Marchands','Founders':'Fondateurs','Governors':'Gouverneurs','Doctors':'Médecins',
    'Nobles':'Nobles','Rebels':'Rebelles','Clerics':'Religieux','Artists':'Artistes','Pirates':'Pirates','Sailors':'Marins','Kin':'Parents',
    'The peoples behind you':'Les peuples derrière vous','Twelve thousand years of migrations and conquests, each tied to the family line it reaches you through.':'Douze mille ans de migrations et de conquêtes, chacune rattachée à la lignée par laquelle elle vous parvient.',
    'In your direct line':'Dans votre lignée directe','In the homeland':'Sur la terre d’origine','By descent':'Par descendance','Which figures':'Quels personnages',
    /* timeline */
    'Filters':'Filtres','Births and deaths':'Naissances et décès','World events':'Événements du monde','Jump to':'Aller à','Search the line':'Chercher dans la ligne',
    'Search the timeline':'Chercher dans la chronologie','Kinds of entry':'Types d’entrée','Families':'Familles','Jump to a century':'Aller à un siècle',
    /* settings and profile (most are already French through T) */
    'Settings':'Réglages','Text size':'Taille du texte','Normal':'Normale','Large':'Grande','Larger':'Très grande','Language':'Langue','Day':'Jour','Night':'Nuit',
    'Switch to day':'Passer en mode jour','Switch to night':'Passer en mode nuit','Your profile':'Votre profil','Welcome':'Bienvenue'
  };
  const MONTHS={January:'janvier',February:'février',March:'mars',April:'avril',May:'mai',June:'juin',July:'juillet',August:'août',September:'septembre',October:'octobre',November:'novembre',December:'décembre'};
  const N=s=>s.replace(/,/g,' ');   /* 1,164 -> 1 164 */
  const KINDS={Planter:'Planteur',Noble:'Noble',Kin:'Parent',House:'Maison',Rebel:'Rebelle',Governor:'Gouverneur',Founder:'Fondateur',Officer:'Officier',Doctor:'Médecin',Pirate:'Pirate',Sailor:'Marin',Scholar:'Savant',Merchant:'Marchand',Artist:'Artiste',Cleric:'Religieux',
    Estate:'Domaine',Church:'Église',Cemetery:'Cimetière',School:'École','Ship landing':'Débarquement',Town:'Ville',Archive:'Archives',Castle:'Château'};
  const COUNTRY={Mauritius:'Maurice','Réunion':'La Réunion',France:'France','South Africa':'Afrique du Sud','United States':'États-Unis',Slovakia:'Slovaquie',Scotland:'Écosse',England:'Angleterre',Seychelles:'Seychelles',Madagascar:'Madagascar'};
  /* labels with a number or a name inside */
  const R=[
    [/^Father: (.+)$/,'Père : $1'],[/^Mother: (.+)$/,'Mère : $1'],[/^Child: (.+)$/,'Enfant : $1'],[/^Go to (.+)$/,'Aller à $1'],[/^Nearest ancestor: (.+)$/,'Ancêtre le plus proche : $1'],
    [/^Born (\d[\d-]*)$/,'Naissance $1'],[/^Born (\d{1,2}) (\w+) (\d{4})$/,(m,d,mo,y)=>'Né le '+d+' '+(MONTHS[mo]||mo)+' '+y],[/^Married (.+)\.$/,'Marié à $1.'],[/^, married (.+)$/,', marié à $1'],[/^, born at (.+)$/,', né à $1'],
    [/^(\d+) to (\d+)$/,'$1 à $2'],[/^(\d[\d-]*) to (\d[\d-]*)$/,'$1 à $2'],[/^to (\d+)$/,'à $1'],[/^(\d+) BC$/,'$1 av. J.-C.'],[/^AD (\d+)$/,'$1 apr. J.-C.'],
    [/^(.+), (Finney|Palicay|Bax de Savignac|Juppin de Fondaumière) line$/,'$1, lignée $2'],
    [/^Sources, (\d+)$/,'Sources, $1'],[/^Sources and evidence \((\d+)\)$/,'Sources et preuves ($1)'],
    [/^([\d,]+) ancestors and ([\d,]+) relatives across (\d+) generations, with (\d+) stories and (\d+) journeys\.$/,(m,a,b,c,d,e)=>N(a)+' ancêtres et '+N(b)+' parents sur '+c+' générations, avec '+d+' histoires et '+e+' voyages.'],
    [/^([\d,]+) people in the family, ([\d,]+) of them living\.$/,(m,a,b)=>N(a)+' personnes dans la famille, dont '+N(b)+' en vie.'],
    [/^([\d,]+) people$/,(m,a)=>N(a)+' personnes'],[/^1 person$/,'1 personne'],[/^([\d,]+) entries$/,(m,a)=>N(a)+' entrées'],[/^1 entry$/,'1 entrée'],
    [/^(\d+) voyages and (\d+) places$/,'$1 voyages et $2 lieux'],[/^(\d+) parts$/,'$1 parties'],[/^Smaller shares, ([\d.]+)%$/,'Parts plus petites, $1 %'],
    [/^(\d{3,4})s$/,'années $1'],[/^(\d{3,4})s: (\d+)$/,'années $1 : $2'],
    [/^(Planter|Noble|Kin|House|Rebel|Governor|Founder|Officer|Doctor|Pirate|Sailor|Scholar|Merchant|Artist|Cleric)(, (?:Finney|Palicay|Bax de Savignac|Juppin de Fondaumière))?$/,(m,k,f)=>KINDS[k]+(f||'')],
    [/^(Estate|Church|Cemetery|School|Ship landing|Town|Archive|Castle|House), (.+)$/,(m,k,c)=>KINDS[k]+', '+(COUNTRY[c]||c)],
    [/^Today: /,'Aujourd’hui : '],
    [/^(\d+)× great-grand(father|mother)$/,(m,n,w)=>(w==='father'?'Aïeul':'Aïeule')+' à la '+(+n+2)+'e génération'],
    [/^Great-great-grand(father|mother)$/,(m,w)=>'Arrière-arrière-grand-'+(w==='father'?'père':'mère')],[/^Great-grand(father|mother)$/,(m,w)=>'Arrière-grand-'+(w==='father'?'père':'mère')],
    [/^Grand(father|mother)$/,(m,w)=>'Grand-'+(w==='father'?'père':'mère')],
    [/^(.+) › (.+)$/,null]  /* a trail of first names: left as it is */
  ];
  /* words added at the end of a line the page builds from data: "…, married X", "Born 2005, born at …" */
  const TAIL=[[/, married (.+)$/,', mariage avec $1'],[/, born at /,', à ']];
  /* a voyage's "from A to B", only in the journeys list */
  const ROUTE=/^(.+?) to (.+)$/;
  const tr=(s,node)=>{const t=s.trim();if(!t||t.length>400)return s;let o=W[t];
    if(o==null)for(const[a,b]of R){if(a.test(t)){o=b==null?t:t.replace(a,b);break}}
    if(o==null&&node&&node.parentElement&&node.parentElement.closest('#v-globe')&&ROUTE.test(t)&&!/\d{4}$/.test(t))o=t.replace(ROUTE,'De $1 à $2');
    let x=o==null?t:o;for(const[a,b]of TAIL)x=x.replace(a,b);if(x!==t)o=x;
    return o==null||o===t?s:s.replace(t,o)};
  const ATTR=['placeholder','aria-label','title'];
  const skip=n=>{const e=n.nodeType===1?n:n.parentElement;return!e||/^(SCRIPT|STYLE|TEXTAREA)$/.test(e.tagName)||e.isContentEditable||!!e.closest('[data-noi18n],.fp-dlg input')};
  const text=n=>{if(skip(n))return;const v=tr(n.nodeValue,n);if(v!==n.nodeValue)n.nodeValue=v};
  const attrs=e=>ATTR.forEach(a=>{const v=e.getAttribute&&e.getAttribute(a);if(v){const o=tr(v);if(o!==v)e.setAttribute(a,o)}});
  function walk(root){if(root.nodeType===3)return text(root);if(root.nodeType!==1||skip(root))return;attrs(root);
    root.querySelectorAll('[placeholder],[aria-label],[title]').forEach(attrs);
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())text(n)}
  new MutationObserver(ms=>{for(const m of ms){
    if(m.type==='characterData')text(m.target);
    else if(m.type==='attributes')attrs(m.target);
    else m.addedNodes.forEach(walk)}}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});
  walk(document.body);
  document.title='Famille : expliquée';
  window.FPI18N={tr};
})();
