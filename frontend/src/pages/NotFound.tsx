import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className="max-w-4xl mx-auto px-4 py-24 text-center">
    <h1 className="font-serif text-4xl font-semibold text-ink mb-4">Página não encontrada</h1>
    <p className="text-ink-soft mb-8">O endereço que você acessou não existe.</p>
    <Link to="/" className="inline-block py-3 px-6 border border-ink text-ink hover:bg-ink hover:text-parchment transition-colors">
      Página Inicial
    </Link>
  </div>
);

export default NotFound;
