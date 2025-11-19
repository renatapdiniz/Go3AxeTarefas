# 🚨 Instruções para Resolução de Problemas em Produção

## ⚠️ Problema Identificado

Você está enfrentando erro ao criar empresas em **PRODUÇÃO**, mas funciona em **DESENVOLVIMENTO**.

### **Causa Raiz**

O banco de dados de **produção** está **desatualizado** em relação ao desenvolvimento. A nova tabela `password_reset_tokens` foi criada apenas no banco de desenvolvimento, causando incompatibilidade de schema.

---

## ✅ Solução: Aplicar Schema em Produção

### **Opção 1: Via Database Pane no Replit (RECOMENDADO)**

1. **Abra a aba "Database" no painel esquerdo do Replit**
2. **Certifique-se de estar em "Production Database"**
3. **Execute este SQL:**

```sql
-- Criar tabela de tokens de redefinição de senha
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS password_reset_tokens_user_id_idx ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS password_reset_tokens_token_idx ON password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS password_reset_tokens_expires_at_idx ON password_reset_tokens(expires_at);
```

4. **Após executar, teste criar uma empresa novamente em produção**

---

### **Opção 2: Via Drizzle (se tiver acesso ao terminal de produção)**

```bash
# Conectar ao ambiente de produção
npm run db:push
```

> ⚠️ **NOTA**: Isso pode pedir confirmação, escolha "No, add the constraint without truncating the table"

---

## 📋 Verificação

Após aplicar a migração, verifique se a tabela foi criada:

```sql
-- Verificar se tabela existe
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'password_reset_tokens';

-- Verificar estrutura
\d password_reset_tokens
```

---

## ✅ Funcionalidades Implementadas

### **1. Sistema "Esqueci minha senha"**

✅ **Backend:**
- Rota `POST /api/forgot-password` - Solicita redefinição
- Rota `POST /api/reset-password` - Redefine senha com token
- Tokens expiram em 1 hora
- Tokens de uso único (não podem ser reutilizados)

✅ **Frontend:**
- Página `/forgot-password` - Solicitar redefinição
- Página `/reset-password/:token` - Definir nova senha
- Link "Esqueci minha senha" na página de login

✅ **Segurança:**
- Tokens criptográficos seguros (32 bytes)
- Proteção contra email enumeration
- Limpeza automática de tokens expirados
- Validação de senha (mínimo 6 caracteres)

---

## 🔍 Como Funciona

### **Fluxo de Recuperação:**

1. **Usuário clica em "Esqueci minha senha?" na página de login**
2. **Digita o email e submete**
3. **Sistema gera token seguro e salva no banco**
4. **Sistema exibe link de redefinição** (em produção, enviará email)
5. **Usuário acessa o link `/reset-password/{token}`**
6. **Define nova senha**
7. **Senha é atualizada e token marcado como usado**
8. **Usuário faz login com a nova senha**

---

## 📧 Envio de Email (Próximo Passo)

**Status Atual:** Links aparecem no console (modo desenvolvimento)

**Para Produção:** Será necessário configurar integração de email (Resend ou SendGrid)

---

## 🐛 Troubleshooting

### **Erro ao criar empresa persiste?**

1. Verifique se a migração foi aplicada em produção
2. Cheque os logs da aplicação em produção
3. Confirme que não há problemas de autenticação/sessão

### **Link de redefinição não funciona?**

1. Verifique se o token não expirou (1 hora de validade)
2. Confirme que o token não foi usado anteriormente
3. Cheque se a tabela `password_reset_tokens` existe em produção

---

## 📝 Logs e Diagnóstico

O sistema loga informações importantes no console:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🔐 PASSWORD RESET REQUEST
📧 Email: usuario@example.com
👤 User: Nome Sobrenome
🔗 Reset Link: https://seu-dominio.replit.app/reset-password/{token}
⏰ Expires: 19/11/2025 23:30:00
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 🎯 Resumo

1. ✅ Sistema de recuperação de senha **IMPLEMENTADO**
2. ⚠️ **AÇÃO NECESSÁRIA:** Aplicar migração SQL em produção (acima)
3. 📧 **PRÓXIMO PASSO:** Configurar envio de emails (opcional)

---

**Dúvidas?** Execute a migração SQL acima no banco de produção e teste novamente!
