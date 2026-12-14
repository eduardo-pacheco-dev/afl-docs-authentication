import { Link } from 'react-router-dom';
import { LegalLayout } from '../components/LegalLayout';

export function PrivacyPage() {
  return (
    <LegalLayout
      title="Política de Privacidade"
      description="Como a AFL Engenharia trata os dados pessoais utilizados na plataforma."
    >
      <p>
        Esta Política descreve como a AFL Engenharia coleta, utiliza, armazena e
        protege dados pessoais no contexto da plataforma de autenticação e acesso
        às aplicações internas.
      </p>

      <section>
        <h2>1. Controlador dos dados</h2>
        <p>
          A AFL Engenharia é a controladora dos dados pessoais tratados na
          plataforma. Contato do canal de privacidade:{' '}
          <a href="mailto:privacidade@aflengenharia.com">
            privacidade@aflengenharia.com
          </a>
          .
        </p>
      </section>

      <section>
        <h2>2. Dados tratados</h2>
        <ul>
          <li>
            <strong>Cadastro:</strong> nome, e-mail, senha armazenada em formato
            de hash com salt, papel de acesso, status da conta e datas de
            criação e atualização.
          </li>
          <li>
            <strong>Autenticação:</strong> tokens de sessão armazenados como
            hash, data de expiração e último acesso.
          </li>
          <li>
            <strong>Login com Google:</strong> nome, e-mail e identificadores
            necessários à validação da conta Google. Não recebemos nem
            armazenamos sua senha do Google.
          </li>
          <li>
            <strong>Recuperação de senha:</strong> tokens de redefinição
            armazenados como hash, com prazo de validade e uso único.
          </li>
          <li>
            <strong>Registros técnicos:</strong> informações geradas pela
            infraestrutura do Google Workspace e do Google Apps Script
            estritamente necessárias ao funcionamento e à segurança do serviço.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Finalidades e bases legais</h2>
        <p>Os dados são utilizados para:</p>
        <ul>
          <li>criar e administrar contas e permissões de acesso;</li>
          <li>autenticar usuários e manter sessões seguras;</li>
          <li>enviar comunicações operacionais, como recuperação de senha;</li>
          <li>prevenir fraudes, abusos e incidentes de segurança;</li>
          <li>cumprir obrigações legais e regulatórias aplicáveis.</li>
        </ul>
        <p>
          O tratamento pode se basear na execução de contrato ou procedimentos
          preliminares, no legítimo interesse para segurança e administração do
          serviço, no cumprimento de obrigação legal ou no consentimento, quando
          aplicável.
        </p>
      </section>

      <section>
        <h2>4. Compartilhamento</h2>
        <p>
          Os dados podem ser processados por provedores de infraestrutura e
          produtividade, especialmente os serviços do Google Workspace e do
          Google Apps Script utilizados para hospedar a aplicação e armazenar as
          informações em planilhas. Não vendemos dados pessoais. O
          compartilhamento com autoridades ocorre apenas quando exigido por lei
          ou ordem competente.
        </p>
      </section>

      <section>
        <h2>5. Cookies e armazenamento local</h2>
        <p>
          A plataforma utiliza armazenamento local do navegador para manter o
          token de sessão e preferências estritamente necessárias. Não utilizamos
          cookies de publicidade ou rastreamento. O fluxo de login com Google
          pode utilizar cookies próprios do Google, sujeitos às políticas da
          conta Google.
        </p>
      </section>

      <section>
        <h2>6. Retenção</h2>
        <p>
          Os dados de conta são mantidos enquanto a conta estiver ativa ou
          enquanto forem necessários às finalidades descritas. Sessões expiram em
          até 7 dias e tokens de recuperação em até 30 minutos. Após o
          encerramento da conta, os dados podem ser eliminados ou mantidos pelo
          prazo necessário ao cumprimento de obrigações legais e à resolução de
          disputas.
        </p>
      </section>

      <section>
        <h2>7. Segurança</h2>
        <p>
          Adotamos medidas técnicas e administrativas para proteger os dados,
          incluindo transmissão por HTTPS, armazenamento de senhas e tokens em
          formato de hash, controle de acesso administrativo e restrição de
          acesso à planilha de dados.
        </p>
      </section>

      <section>
        <h2>8. Direitos do titular</h2>
        <p>
          Nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), o
          titular pode solicitar:
        </p>
        <ul>
          <li>confirmação da existência de tratamento;</li>
          <li>acesso, correção ou atualização dos dados;</li>
          <li>anonimização, bloqueio ou eliminação de dados desnecessários;</li>
          <li>informações sobre compartilhamento;</li>
          <li>portabilidade, quando aplicável;</li>
          <li>revogação do consentimento, quando essa for a base legal.</li>
        </ul>
        <p>
          As solicitações podem ser enviadas para{' '}
          <a href="mailto:privacidade@aflengenharia.com">
            privacidade@aflengenharia.com
          </a>
          . Poderemos solicitar informações adicionais para confirmar a
          identidade do solicitante.
        </p>
      </section>

      <section>
        <h2>9. Transferência internacional</h2>
        <p>
          O uso de serviços do Google pode envolver processamento de dados fora
          do Brasil, observadas as salvaguardas e os mecanismos contratuais
          adotados pelo provedor.
        </p>
      </section>

      <section>
        <h2>10. Menores de idade</h2>
        <p>
          A plataforma é destinada a usuários profissionais e não é direcionada
          a menores de 18 anos.
        </p>
      </section>

      <section>
        <h2>11. Alterações desta política</h2>
        <p>
          Esta Política pode ser atualizada para refletir mudanças no serviço ou
          na legislação. A data da última atualização será indicada no topo desta
          página e alterações relevantes poderão ser comunicadas pelos canais
          institucionais.
        </p>
      </section>

      <section>
        <h2>12. Contato</h2>
        <p>
          Para dúvidas sobre privacidade ou exercício de direitos, utilize{' '}
          <a href="mailto:privacidade@aflengenharia.com">
            privacidade@aflengenharia.com
          </a>
          . Consulte também os <Link to="/termos">Termos de Uso</Link>.
        </p>
      </section>
    </LegalLayout>
  );
}
