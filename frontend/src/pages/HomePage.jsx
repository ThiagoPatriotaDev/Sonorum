import React from 'react';
import SonicSculpture from '../components/SonicSculpture.jsx';
import NewsHighlights from '../components/NewsHighlights.jsx';
import '../styles/home-v15.css';

const image = path => `${import.meta.env.BASE_URL}images/${path}`;

const instruments = [
  { name: 'Violão', description: 'Cordas, ritmo e harmonia', id: 'violao' },
  { name: 'Piano', description: 'Teclas, expressão e teoria', id: 'teclado' },
  { name: 'Violino', description: 'Melodia, arco e escuta', id: 'violino' },
  { name: 'Flauta', description: 'Respiração e musicalidade', id: 'flauta' },
];

const pathways = [
  { id: 'curso', title: 'O curso', description: 'Conheça a proposta de formação musical.', action: 'Conhecer o curso' },
  { id: 'matriz', title: 'Currículo', description: 'Explore os componentes da formação.', action: 'Consultar matriz' },
  { id: 'eventos', title: 'Programação', description: 'Acompanhe eventos e apresentações.', action: 'Abrir agenda' },
];

export default function HomePage({ onNavigate, onChooseInstrument, onOpenPublicSection, onArticle, user, onOpenAuth }) {
  const student = user?.role === 'student';
  const openStudio = () => {
    if (!user) { onOpenAuth(); return; }
    if (student) onNavigate('partituras');
  };
  return (
    <div className="home-page">
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          
          <h1 id="hero-title"><span className="hero-line">Toda grande</span><span className="hero-line">história começa</span><em className="hero-line">com um som<span>.</span></em></h1>
          <p>Descubra o universo do curso de Música, aprenda com outras pessoas e transforme suas ideias em partituras. Seu próximo acorde começa aqui.</p>
          <div className="hero-buttons">
            <button className="btn btn-primary hero-cta" onClick={() => onNavigate('ensino')}>Explorar o Sonorum <span>↗</span></button>
            <button className="btn btn-text" onClick={() => document.getElementById('sobre-curso')?.scrollIntoView({ behavior: 'smooth' })}>Conhecer o curso <span>↘</span></button>
          </div>
        </div>
        <SonicSculpture />
        <button type="button" className="hero-scroll-cue" aria-label="Rolar para conhecer o curso" onClick={() => document.getElementById('sobre-curso')?.scrollIntoView({behavior:'smooth'})}><span>DESCUBRA MAIS</span><span className="hero-scroll-arrow" aria-hidden="true">↓</span></button>
      </section>
      <section className="home-intro v15-intro" id="sobre-curso" aria-labelledby="v15-course-title">
        <figure className="intro-beethoven-portrait v15-portrait">
          <img src={image('home/beethoven-editorial.webp')} alt="Ilustração de Ludwig van Beethoven em tons de verde, azul e violeta" width="734" height="590" loading="lazy" decoding="async" />
          <figcaption>Ludwig van Beethoven <span>·</span> Ilustração artística</figcaption>
        </figure>
        <div className="intro-main">
          <div className="section-kicker">O CURSO DE MÚSICA</div>
          <h2 id="v15-course-title">Mais que estudar música.<br /><em>Fazer parte dela.</em></h2>
          <p>A música reúne prática, teoria, criatividade e expressão. A formação musical é um espaço para experimentar, desenvolver a escuta e construir conhecimento por meio da arte.</p>
          <p>O Sonorum aproxima estudantes, professores e comunidade, reunindo experiências de aprendizagem e informações sobre o curso em um único lugar.</p>
          <button type="button" className="home-public-cta" onClick={() => onOpenPublicSection('curso')}>Conhecer o curso <span aria-hidden="true">↗</span></button>
        </div>
      </section>
      <NewsHighlights onNavigate={onNavigate} onArticle={onArticle} />
      <section className="instrument-feature v15-instruments" aria-labelledby="v15-instruments-title">
        <div className="feature-heading">
          <div><div className="section-kicker">EXPERIMENTE NOVOS SONS</div><h2 id="v15-instruments-title">Qual som combina<br /><em>com você?</em></h2></div>
          <button className="text-link" onClick={() => onNavigate('ensino')}>Ver todas as aulas <span aria-hidden="true">↗</span></button>
        </div>
        <div className="feature-grid">
          {instruments.map(i => <button type="button" className={`feature-instrument feature-${i.id} v15-instrument-card`} key={i.id} onClick={() => onChooseInstrument(i.id)}>
            <span className="v15-instrument-photo"><img src={image(`instruments/${i.id}.webp`)} alt="" width="900" height="520" loading="lazy" decoding="async" /></span>
            <span className="feature-bottom"><span><strong>{i.name}</strong><small>{i.description}</small></span><span className="feature-arrow" aria-hidden="true">↗</span></span>
          </button>)}
        </div>
      </section>
      <section className="home-path v15-studio" aria-labelledby="v15-studio-title">
        <div className="path-art v15-score-art"><img src={image('home/partituras.svg')} alt="Folhas de partitura em perspectiva, com notas e pautas musicais" width="760" height="580" loading="lazy" decoding="async" /></div>
        <div className="path-copy">
          <div className="section-kicker">ESTÚDIO DIGITAL</div>
          <h2 id="v15-studio-title">Seu som merece<br /><em>sair do papel.</em></h2>
          <p>Transforme ideias em composições, experimente novas melodias e dê vida às suas partituras em um estúdio digital.</p>
          <button type="button" className="btn btn-primary" disabled={Boolean(user && !student)} aria-describedby="v15-studio-access" onClick={openStudio}>Abrir estúdio de partituras <span aria-hidden="true">↗</span></button>
          <small className="v15-studio-access" id="v15-studio-access"><svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="2"/><path d="M7 9V6a3 3 0 0 1 6 0v3"/></svg>Disponível para estudantes.</small>
        </div>
      </section>
      <section className="course-info v15-pathways" aria-labelledby="v15-pathways-title">
        <div className="v15-pathways-heading"><div><div className="section-kicker">DESCUBRA SUA PRÓXIMA ETAPA</div><h2 id="v15-pathways-title">Quer transformar paixão<br />em <em>caminho?</em></h2></div><p>Explore a formação, consulte a matriz curricular e acompanhe as atividades publicadas pelo curso.</p></div>
        <div className="v15-pathways-grid">{pathways.map(item => <button type="button" className="v15-pathway" key={item.id} onClick={() => item.id === 'eventos' ? onNavigate('eventos') : onOpenPublicSection(item.id)}>
          <span className="v15-pathway-image"><img src={image(`navigation/${item.id}.svg`)} alt="" width="600" height="400" loading="lazy" decoding="async" /></span>
          <span className="v15-pathway-content"><strong>{item.title}</strong><span>{item.description}</span><span className="v15-pathway-action">{item.action}<span aria-hidden="true">↗</span></span></span>
        </button>)}</div>
        <p className="course-disclaimer">As informações oficiais são disponibilizadas após validação e publicação pela coordenação.</p>
      </section>
      <footer className="sonorum-footer"><span>sonorum<span>.</span></span><p>A música é melhor quando circula.</p><button onClick={() => onNavigate('comunidade')}>Conhecer a comunidade ↗</button><small>© {new Date().getFullYear()} SONORUM</small></footer>
    </div>
  );
}
