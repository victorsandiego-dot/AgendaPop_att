import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
const agendaPopIcon = '/android-chrome-192x192.png';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signUp(email, password);
    setLoading(false);
    if (error) {
      let msg = error.message;
      if (msg.includes('database error saving new user')) {
        msg = 'Erro temporário no servidor. Tente novamente em alguns segundos.';
      } else if (msg.includes('already registered')) {
        msg = 'Este email já está cadastrado. Tente fazer login.';
      }
      toast({ title: 'Erro ao criar conta', description: msg, variant: 'destructive' });
    } else {
      toast({ title: 'Conta criada com sucesso!', description: 'Confirme seu email depois para maior segurança.' });
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <img src={agendaPopIcon} alt="AgendaPop" className="mx-auto h-24 w-24 sm:h-28 sm:w-28 rounded-2xl" />
          <h1 className="text-2xl font-bold text-foreground">AgendaPop</h1>
          <p className="text-sm text-muted-foreground">Crie sua conta gratuita</p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl bg-card p-5 shadow-card space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Email</label>
            <Input type="email" placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Senha</label>
            <Input type="password" placeholder="Mínimo 6 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          </div>
          <Button type="submit" className="w-full gradient-primary h-11 font-semibold" disabled={loading}>
            {loading ? 'Criando...' : 'Criar Conta'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Já tem conta?{' '}
          <Link to="/login" className="text-primary font-semibold hover:underline">Entrar</Link>
        </p>
      </div>
    </div>
  );
}
