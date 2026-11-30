# Carregado por BASH_ENV em todas as etapas bash do backup diário.
# Guarda a saída de erro em um arquivo único para que a etapa final possa
# registrar o retorno da falha no Log de Backup.
if [ -n "${CAPTURAR_ERRO:-}" ]; then
  if [ ! -f "$CAPTURAR_ERRO" ]; then
    : > "$CAPTURAR_ERRO" 2>/dev/null || true
  fi
  exec 2> >(tee -a "$CAPTURAR_ERRO" >&2)
fi
