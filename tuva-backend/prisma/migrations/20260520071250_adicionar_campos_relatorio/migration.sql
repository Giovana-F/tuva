-- AlterTable
ALTER TABLE "relatorios_turma" ADD COLUMN     "anotacaoProfessor" TEXT,
ADD COLUMN     "salvo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "titulo" TEXT;
