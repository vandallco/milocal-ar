import { redirect } from 'next/navigation';

export default async function MinoristaFavoritosRedirect() {
  redirect('/minorista/mayoristas?tab=favoritos');
}

