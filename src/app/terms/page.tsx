
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import Link from "next/link";

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto max-w-4xl py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-headline">📄 Termos de Uso — PetSignal</CardTitle>
          <CardDescription>Última atualização: 22 de outubro de 2025</CardDescription>
        </CardHeader>
        <CardContent className="prose prose-lg max-w-none dark:prose-invert">
          <p>
            Estes Termos de Uso regulam o acesso e o uso do aplicativo PetSignal, desenvolvido para ajudar tutores de pets a organizarem os cuidados com seus animais. Ao utilizar o aplicativo, você concorda com estes termos e se compromete a segui-los.
          </p>

          <h2><strong>1. Sobre o PetSignal</strong></h2>
          <p>O PetSignal é um aplicativo que permite ao usuário:</p>
          <ul>
            <li>Registrar e controlar consultas veterinárias;</li>
            <li>Acompanhar exames, vacinas, medicações e serviços como banho e tosa;</li>
            <li>Monitorar gastos relacionados ao pet.</li>
          </ul>
          <p>O app está disponível em versão gratuita, que exibe anúncios do Google Ads/AdMob. Futuramente poderá ser oferecida uma versão paga com recursos adicionais.</p>

          <h2><strong>2. Uso do Aplicativo</strong></h2>
          <p>O usuário deve:</p>
          <ul>
            <li>Fornecer informações verdadeiras ao registrar dados no app;</li>
            <li>Utilizar o app apenas para fins lícitos;</li>
            <li>Proteger suas credenciais de acesso.</li>
          </ul>
          <p>O uso indevido do app ou tentativa de violar sua segurança poderá resultar na suspensão ou exclusão da conta.</p>

          <h2><strong>3. Armazenamento e Processamento de Dados</strong></h2>
          <p>Todos os dados fornecidos são armazenados, processados e protegidos pela infraestrutura do Google Firebase, incluindo:</p>
          <ul>
            <li>Cloud Firestore (banco de dados)</li>
            <li>Firebase Authentication (autenticação e login)</li>
            <li>Firebase Storage (armazenamento de arquivos, fotos e documentos)</li>
          </ul>
          <p>Os dados são utilizados apenas para o funcionamento do aplicativo e não são vendidos ou compartilhados com terceiros sem o consentimento do usuário, salvo em casos exigidos por lei.</p>

          <h3>3.1 Coleta, Armazenamento e Processamento de Dados (Fluxo Técnico Completo)</h3>
          <p>Para garantir a funcionalidade e segurança do PetSignal, os dados fornecidos por você seguem um fluxo seguro e transparente:</p>
          <ol>
              <li><strong>Coleta no Aplicativo:</strong> As informações que você insere (como dados do pet, registros de saúde ou fotos) são capturadas pela interface do nosso aplicativo.</li>
              <li><strong>Transmissão Segura:</strong> Utilizando o kit de desenvolvimento oficial do Google Firebase (SDK), esses dados são enviados de forma criptografada (via HTTPS) para os servidores do Google Cloud.</li>
              <li><strong>Armazenamento Especializado:</strong> Na nuvem do Google, seus dados são organizados e armazenados em serviços específicos e seguros do Firebase:
                  <ul>
                      <li><strong>Cloud Firestore:</strong> Armazena informações estruturadas, como perfis de pets, históricos de vacinas, consultas e despesas.</li>
                      <li><strong>Firebase Storage:</strong> Armazena os arquivos que você envia, como fotos de perfil, imagens de pets e documentos anexados (ex: comprovantes de vacina).</li>
                      <li><strong>Firebase Authentication:</strong> Gerencia suas informações de conta (nome, e-mail, senha) de forma segura para controlar o acesso ao aplicativo.</li>
                      <li><strong>Cloud Functions for Firebase:</strong> Executa lógicas específicas no servidor, como o compartilhamento de perfis entre usuários, sem expor regras de negócio no aplicativo.</li>
                  </ul>
              </li>
          </ol>
          <p>Todos os seus dados são armazenados na infraestrutura do Google Cloud na região <code>southamerica-east1</code> (São Paulo, Brasil). O acesso a essas informações é protegido pelas robustas regras de segurança do Firebase.</p>
          <p>Em caso de dúvidas ou solicitações relacionadas aos seus dados, entre em contato pelo e-mail <Link href="mailto:contato@studiocompass.com.br">contato@studiocompass.com.br</Link>.</p>

          <h2><strong>4. Publicidade</strong></h2>
          <p>A versão gratuita do PetSignal exibe anúncios por meio do Google Ads/AdMob, que podem utilizar cookies e identificadores para personalizar anúncios conforme as configurações da sua conta Google.</p>

          <h2><strong>5. Isenção de Responsabilidade</strong></h2>
          <p>O PetSignal não substitui orientação veterinária profissional;</p>
          <p>As informações fornecidas no app são baseadas nos dados inseridos pelo usuário;</p>
          <p>O uso do aplicativo é de responsabilidade exclusiva do usuário.</p>

          <h2><strong>6. Propriedade Intelectual</strong></h2>
          <p>Todo o conteúdo, design, código-fonte e marca PetSignal pertencem à sua criadora. É proibida a cópia, reprodução ou modificação sem autorização prévia.</p>

          <h2><strong>7. Alterações nos Termos</strong></h2>
          <p>Estes Termos podem ser modificados a qualquer momento. O uso contínuo do app após as alterações indica concordância com a nova versão.</p>

          <h2><strong>8. Cancelamento e Exclusão de Dados</strong></h2>
          <p>O usuário pode solicitar a exclusão de seus dados e/ou da conta a qualquer momento, entrando em contato pelo e-mail <Link href="mailto:contato@studiocompass.com.br">contato@studiocompass.com.br</Link>.</p>

          <h2><strong>9. Contato</strong></h2>
          <p>
            Em caso de dúvidas, sugestões ou solicitações relacionadas a estes Termos, envie e-mail para:
            <br />
            📩 <Link href="mailto:contato@studiocompass.com.br">contato@studiocompass.com.br</Link>
          </p>

          <h2><strong>✅ Aceite</strong></h2>
          <p>Ao clicar em “Li e Aceito” ou continuar utilizando o PetSignal, você declara que leu, compreendeu e aceita todos os termos acima.</p>

        </CardContent>
      </Card>
    </div>
  );
}
