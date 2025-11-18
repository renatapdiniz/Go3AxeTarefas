import { db } from "./db";
import { companies, users } from "@shared/schema";
import * as bcrypt from "bcrypt";
import { sql } from "drizzle-orm";

/**
 * Script de Seed para Go3Axe Task Manager
 * 
 * Este script popula o banco de dados com dados iniciais:
 * - Empresas exemplo
 * - Usuário admin inicial (opcional)
 * 
 * IMPORTANTE: Execute este script APENAS UMA VEZ após deploy inicial!
 * 
 * Para rodar:
 * NODE_ENV=production tsx server/seed.ts
 */

async function seed() {
  console.log("🌱 Iniciando seed do banco de dados...\n");

  try {
    // 1. Criar empresas exemplo
    console.log("📦 Criando empresas exemplo...");
    
    const companiesData = [
      {
        name: "TechSolutions Ltda",
        description: "Empresa de soluções tecnológicas e consultoria em TI"
      },
      {
        name: "Marketing Digital Pro",
        description: "Agência especializada em marketing digital e redes sociais"
      },
      {
        name: "Construções Silva & Filho",
        description: "Construtora com foco em obras residenciais e comerciais"
      },
      {
        name: "Advocacia Santos Associados",
        description: "Escritório de advocacia empresarial e tributária"
      },
      {
        name: "Clínica Médica Saúde Total",
        description: "Clínica médica com diversas especialidades"
      }
    ];

    const createdCompanies = await db.insert(companies)
      .values(companiesData)
      .onConflictDoNothing()
      .returning();
    
    console.log(`✅ ${createdCompanies.length} empresas criadas/verificadas com sucesso!\n`);

    // 2. Criar usuário admin inicial (OPCIONAL)
    // Descomente as linhas abaixo se quiser criar um admin inicial
    
    /*
    console.log("👤 Criando usuário admin inicial...");
    
    const adminEmail = "admin@go3axe.com";
    const adminPassword = "Admin@2024"; // MUDE ESTA SENHA APÓS O PRIMEIRO LOGIN!
    
    // Verificar se já existe um admin
    const existingAdmin = await db.select()
      .from(users)
      .where(sql`${users.email} = ${adminEmail}`)
      .limit(1);
    
    if (existingAdmin.length > 0) {
      console.log("⚠️  Admin já existe, pulando criação...\n");
    } else {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      
      const [admin] = await db.insert(users)
        .values({
          email: adminEmail,
          password: hashedPassword,
          firstName: "Administrador",
          lastName: "Sistema",
          role: "admin",
          status: "approved"
        })
        .returning();
      
      console.log(`✅ Admin criado com sucesso!`);
      console.log(`   Email: ${adminEmail}`);
      console.log(`   Senha: ${adminPassword}`);
      console.log(`   ⚠️  IMPORTANTE: Mude a senha após o primeiro login!\n`);
    }
    */

    console.log("🎉 Seed concluído com sucesso!");
    console.log("\nPróximos passos:");
    console.log("1. Acesse a aplicação e registre o primeiro usuário (será admin automaticamente)");
    console.log("2. OU descomente o código de criação de admin neste script e rode novamente");
    console.log("\n✨ O banco de dados está pronto para uso!");

  } catch (error) {
    console.error("❌ Erro ao executar seed:", error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

// Executar seed
seed();
