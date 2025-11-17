
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto max-w-4xl py-12">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-headline">📜 Política de Privacidade — PetSignal</CardTitle>
          <CardDescription>Última atualização: 22 de outubro de 2025</CardDescription>
        </CardHeader>
        <CardContent className="prose prose-lg max-w-none dark:prose-invert">
          <p>
            A sua privacidade é muito importante para nós. Esta Política de Privacidade explica como o PetSignal coleta, usa e protege suas informações. Ao utilizar o aplicativo, você concorda com os termos descritos aqui.
          </p>

          <h2><strong>1. Informações Coletadas</strong></h2>
          <p>O PetSignal coleta apenas as informações necessárias para o funcionamento do app, incluindo:</p>
          <ul>
            <li>Dados de cadastro (nome, e-mail, senha);</li>
            <li>Informações sobre os pets (nome, espécie, raça, idade, histórico de saúde etc.);</li>
            <li>Imagens e documentos enviados por você (como fotos, comprovantes de vacina e receitas);</li>
            <li>Dados técnicos do dispositivo (para funcionamento e segurança).</li>
          </ul>
          <p>Essas informações são usadas apenas para garantir que o aplicativo funcione corretamente e proporcione a melhor experiência ao usuário.</p>

          <h2><strong>2. Como Utilizamos as Informações</strong></h2>
          <p>Os dados coletados são utilizados para:</p>
          <ul>
            <li>Criar e gerenciar sua conta no aplicativo;</li>
            <li>Permitir que você registre e acompanhe os cuidados do seu pet;</li>
            <li>Melhorar o desempenho e a experiência de uso;</li>
            <li>Exibir anúncios personalizados (na versão gratuita).</li>
          </ul>
          <p>O PetSignal não vende, troca nem compartilha suas informações com terceiros, exceto quando exigido por lei.</p>

          <h2><strong>3. Armazenamento e Segurança dos Dados</strong></h2>
          <p>Seus dados são armazenados em servidores seguros fornecidos pelo Google Firebase, que utiliza tecnologias de ponta em criptografia e autenticação. Os serviços utilizados incluem:</p>
          <ul>
            <li>Cloud Firestore: armazena as informações de perfil e histórico do seu pet.</li>
            <li>Firebase Authentication: gerencia suas credenciais de login com segurança.</li>
            <li>Firebase Storage: guarda imagens e documentos enviados por você.</li>
          </ul>
          <p>O PetSignal segue as melhores práticas de segurança recomendadas pelo Google Cloud.</p>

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

          <h2><strong>4. Uso de Cookies e Tecnologias Semelhantes</strong></h2>
          <p>A versão gratuita do PetSignal utiliza Google Ads/AdMob, que pode usar cookies e identificadores para exibir anúncios personalizados. Você pode desativar a personalização de anúncios nas configurações da sua conta Google.</p>

          <h2><strong>5. Direitos do Usuário</strong></h2>
          <p>Você pode a qualquer momento:</p>
          <ul>
            <li>Solicitar a exclusão da sua conta e de todos os dados associados;</li>
            <li>Solicitar acesso às informações armazenadas sobre você;</li>
            <li>Corrigir dados incorretos ou desatualizados.</li>
          </ul>
          <p>Para exercer seus direitos, entre em contato pelo e-mail <Link href="mailto:contato@studiocompass.com.br">contato@studiocompass.com.br</Link>.</p>

          <h2><strong>6. Retenção de Dados</strong></h2>
          <p>Seus dados são mantidos apenas enquanto sua conta estiver ativa ou enquanto forem necessários para cumprir obrigações legais ou operacionais. Após a exclusão da conta, as informações são removidas de forma segura.</p>

          <h2><strong>7. Alterações Nesta Política</strong></h2>
          <p>Podemos atualizar esta Política de Privacidade periodicamente. Quando isso ocorrer, informaremos os usuários dentro do aplicativo. O uso contínuo do app após as alterações significa que você concorda com os novos termos.</p>

          <h2><strong>8. Contato</strong></h2>
          <p>
            Em caso de dúvidas sobre esta Política ou sobre o uso de seus dados, entre em contato conosco:
            <br />
            📩 <Link href="mailto:contato@studiocompass.com.br">contato@studiocompass.com.br</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
