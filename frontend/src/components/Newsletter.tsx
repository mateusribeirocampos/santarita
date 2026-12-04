import { useState } from 'react';
import { apiService } from '../services/api';

const Newsletter = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus('sending');
    try {
      await apiService.subscribeNewsletter(email);
      setEmail('');
      setStatus('done');
    } catch {
      setStatus('error');
    }
  };

  return (
    <div className="mt-12 bg-parchment-dim border border-line p-8 text-center">
      <h3 className="font-serif text-2xl font-semibold mb-4 text-ink">Inscreva-se na nossa Newsletter</h3>
      <p className="text-ink-soft mb-6">
        Fique atualizado com as últimas notícias e anúncios. Seu e-mail será usado somente para isso.
      </p>
      <form onSubmit={handleSubmit} className="max-w-md mx-auto flex gap-4">
        <input
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-label="Seu e-mail"
          placeholder="Digite seu email"
          className="flex-1 px-4 py-2 border border-line focus:ring-1 focus:ring-wine focus:border-wine outline-none bg-parchment"
        />
        <button
          type="submit"
          disabled={status === 'sending'}
          className="border border-ink text-ink px-6 py-2 hover:bg-ink hover:text-parchment transition-colors disabled:opacity-50"
        >
          Inscreva-se
        </button>
      </form>
      <p role="status" className="mt-4 text-sm text-wine">
        {status === 'done' && 'Inscrição registrada. Obrigado!'}
        {status === 'error' && 'Não foi possível registrar. Tente novamente mais tarde.'}
      </p>
    </div>
  );
};

export default Newsletter;
