import { Link } from 'react-router-dom';
import { LegalLayout } from '../components/LegalLayout';

export function TermsPage() {
  return (
    <LegalLayout
      title="Termos de Uso"
      description="Condições para acessar e utilizar a plataforma AFL Engenharia."
    >
      <p>
        Estes Termos de Uso regulam o acesso e a utilização da plataforma
        disponibilizada pela AFL Engenharia, incluindo a área de autenticação,
        o catálogo de aplicações e os documentos técnicos acessíveis por meio
        dela.
      </p>

      <section>
        <h2>1. Aceitação dos termos</h2>
        <p>
          Ao criar uma conta, acessar ou utilizar a plataforma, você declara que
          leu e concorda com estes Termos e com a{' '}
          <Link to="/privacidade">Política de Privacidade</Link>. Caso não
          concorde, não utilize o serviço.
        </p>
      </section>

      <section>
        <h2>2. Descrição do serviço</h2>
        <p>
          O ambiente reúne aplicações, documentos e recursos de consulta
          interna da AFL Engenharia. O acesso é destinado a usuários autorizados
          e pode variar conforme o papel atribuído à conta.
        </p>
      </section>

      <section>
        <h2>3. Cadastro e segurança da conta</h2>
        <ul>
          <li>
            Você deve fornecer informações verdadeiras, completas e mantê-las
            atualizadas.
          </li>
          <li>
            As credenciais são pessoais e intransferíveis. Não compartilhe sua
            senha ou tokens de sessão.
          </li>
          <li>
            Comunique imediatamente qualquer uso não autorizado ou suspeita de
            comprometimento da conta.
          </li>
          <li>
            Contas autenticadas pelo Google também estão sujeitas às políticas e
            aos termos da conta Google utilizada.
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Uso permitido</h2>
        <p>
          A plataforma deve ser utilizada exclusivamente para fins profissionais
          e atividades autorizadas pela AFL Engenharia. É proibido, entre outras
          condutas:
        </p>
        <ul>
          <li>
            tentar burlar autenticação, permissões ou controles de acesso;
          </li>
          <li>
            acessar, copiar ou divulgar dados de terceiros sem autorização;
          </li>
          <li>
            automatizar acessos de forma abusiva, sobrecarregar o serviço ou
            interferir em seu funcionamento;
          </li>
          <li>
            introduzir código malicioso ou utilizar a plataforma para atividades
            ilícitas;
          </li>
          <li>
            violar direitos de propriedade intelectual, privacidade ou
            confidencialidade.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Conteúdo e propriedade intelectual</h2>
        <p>
          Documentos, marcas, layouts, textos, códigos e demais conteúdos
          disponibilizados pertencem à AFL Engenharia ou a seus licenciantes. O
          acesso não transfere qualquer direito de propriedade. A reprodução ou
          distribuição externa depende de autorização prévia.
        </p>
      </section>

      <section>
        <h2>6. Disponibilidade e alterações</h2>
        <p>
          O serviço pode passar por manutenções, atualizações ou interrupções
          temporárias. Funcionalidades podem ser alteradas, suspensas ou
          descontinuadas, observadas as necessidades operacionais e de
          segurança.
        </p>
      </section>

      <section>
        <h2>7. Suspensão e encerramento</h2>
        <p>
          Podemos suspender ou encerrar o acesso em caso de violação destes
          Termos, risco à segurança ou determinação legal. O usuário pode
          solicitar o encerramento da conta pelos canais de contato.
        </p>
      </section>

      <section>
        <h2>8. Limitação de responsabilidade</h2>
        <p>
          Na extensão permitida pela legislação aplicável, a AFL Engenharia não
          se responsabiliza por indisponibilidades, perdas decorrentes de uso
          indevido das credenciais ou por conteúdos de sites de terceiros
          acessados a partir da plataforma. O serviço é fornecido conforme sua
          disponibilidade e configuração.
        </p>
      </section>

      <section>
        <h2>9. Privacidade</h2>
        <p>
          O tratamento de dados pessoais é descrito na{' '}
          <Link to="/privacidade">Política de Privacidade</Link>, que integra
          estes Termos.
        </p>
      </section>

      <section>
        <h2>10. Legislação e foro</h2>
        <p>
          Estes Termos são regidos pela legislação brasileira. Eventuais
          controvérsias serão submetidas ao foro competente conforme a lei,
          observadas as regras aplicáveis à relação entre as partes.
        </p>
      </section>

      <section>
        <h2>11. Contato</h2>
        <p>
          Dúvidas sobre estes Termos podem ser enviadas para{' '}
          <a href="mailto:contato@aflengenharia.com">
            contato@aflengenharia.com
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
}
