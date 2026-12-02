-- O resumo da Ficha de Espera passou para o dashboard principal.
-- Remove a permissão e a opção de menu do dashboard separado.
delete from public.usuario_menu where chave = 'fichaespera_dashboard';
