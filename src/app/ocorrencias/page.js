
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";
import styles from "./page.module.css";

const NIVEL_CLASSE = {
  Leve: "pillNivelLeve",
  Grave: "pillNivelGrave",
  Gravissimo: "pillNivelGravissimo",
};

const STATUS_CLASSE = {
  "Em andamento": "dotAndamento",
  Finalizado: "dotFinalizado",
  Cancelado: "dotCancelado",
};

function formatarData(data) {
  if (!data) return "";

  return new Date(`${data.split("T")[0]}T12:00:00`)
    .toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
    })
    .replace(".", "");
}

function parseCategorias(categorias) {
  if (Array.isArray(categorias)) return categorias;
  if (!categorias) return [];

  try {
    const resultado = JSON.parse(categorias);
    return Array.isArray(resultado) ? resultado : [resultado];
  } catch {
    return [categorias];
  }
}

function IconeEnvolvidos() {
  return (
    <svg
      className={styles.iconeEnvolvidos}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export default function Ocorrencias() {
  const router = useRouter();

  const [ocorrencias, setOcorrencias] = useState([]);
  const [ocorrenciaSelecionada, setOcorrenciaSelecionada] = useState(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [menuAberto, setMenuAberto] = useState(null);

  const [status, setStatus] = useState("");
  const [dataFiltro, setDataFiltro] = useState("");
  const [tipoEnvolvido, setTipoEnvolvido] = useState("");

  // Busca as ocorrências cadastradas.
  useEffect(() => {
    async function buscarOcorrencias() {
      setCarregando(true);
      setErro("");

      const camposEnvolvidos = `
        id,
        nome,
        matricula,
        tipo
      `;

      let consulta = supabase
        .from("ocorrencia")
        .select(
          tipoEnvolvido
            ? `*,
               ocorrencia_envolvido!inner (
                 envolvido!inner (${camposEnvolvidos})
               )`
            : `*,
               ocorrencia_envolvido (
                 envolvido (${camposEnvolvidos})
               )`
        )
        .order("data", { ascending: false });

      if (status) {
        consulta = consulta.eq("status", status);
      }

      if (dataFiltro) {
        const [ano, mes, dia] = dataFiltro.split("-").map(Number);

        const proximoDia = new Date(
          Date.UTC(ano, mes - 1, dia + 1)
        )
          .toISOString()
          .split("T")[0];

        consulta = consulta
          .gte("data", dataFiltro)
          .lt("data", proximoDia);
      }

      if (tipoEnvolvido) {
        consulta = consulta.eq(
          "ocorrencia_envolvido.envolvido.tipo",
          tipoEnvolvido
        );
      }

      const { data, error } = await consulta;

      if (error) {
        setErro(error.message);
      } else {
        setOcorrencias(data || []);
      }

      setCarregando(false);
    }

    buscarOcorrencias();
  }, [status, dataFiltro, tipoEnvolvido]);

  // Abre automaticamente a ocorrência recebida pela URL.
  useEffect(() => {
    const parametros = new URLSearchParams(window.location.search);
    const id = parametros.get("visualizar");

    if (!id) return;

    let ativo = true;

    async function buscarOcorrenciaNotificada() {
      const { data, error } = await supabase
        .from("ocorrencia")
        .select(`
          *,
          ocorrencia_envolvido (
            envolvido (
              id,
              nome,
              matricula,
              tipo
            )
          )
        `)
        .eq("id", id)
        .maybeSingle();

      if (!ativo) return;

      if (error) {
        setErro(error.message);
        return;
      }

      if (!data) {
        setErro("Esta ocorrência não existe ou foi excluída.");
        return;
      }

      setOcorrenciaSelecionada(data);
    }

    buscarOcorrenciaNotificada();

    return () => {
      ativo = false;
    };
  }, []);

  async function excluirOcorrencia(id) {
    if (!window.confirm("Deseja excluir esta ocorrência?")) return;

    setMenuAberto(null);

    const { error } = await supabase
      .from("ocorrencia")
      .delete()
      .eq("id", id);

    if (error) {
      alert(`Erro ao excluir: ${error.message}`);
      return;
    }

    setOcorrencias((lista) =>
      lista.filter((ocorrencia) => ocorrencia.id !== id)
    );
  }

  function visualizarOcorrencia(ocorrencia) {
    setOcorrenciaSelecionada(ocorrencia);
    setMenuAberto(null);
  }

  // Retorna para a lista e remove o parâmetro da URL.
  function voltarLista() {
    setOcorrenciaSelecionada(null);
    setErro("");
    router.replace("/ocorrencias");
  }

  const categorias = parseCategorias(
    ocorrenciaSelecionada?.categorias
  );

  const envolvidos = (
    ocorrenciaSelecionada?.ocorrencia_envolvido || []
  )
    .map((item) => item.envolvido)
    .filter(Boolean);

  return (
    <div className={styles.overlay}>
      <div className={styles.card}>
        <header className={styles.header}>
          {ocorrenciaSelecionada ? (
            <>
              <button
                type="button"
                className={styles.backButton}
                onClick={voltarLista}
                aria-label="Voltar"
              >
                ←
              </button>

              <h1>Ocorrência</h1>

              <span className={styles.headerEspaco} />
            </>
          ) : (
            <>
              <Link
                href="/ocorrencias"
                className={styles.backButton}
                aria-label="Voltar para ocorrências"
              >
                ←
              </Link>

              <h1>Ocorrências</h1>

              <Link
                href="/notificacoes"
                className={styles.botaoNotificacoes}
                aria-label="Notificações"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                  <path d="M10 21h4" />
                </svg>
              </Link>
            </>
          )}
        </header>

        {ocorrenciaSelecionada ? (
          <main className={styles.detalheBody}>
            <div className={styles.detalheTags}>
              {ocorrenciaSelecionada.nivel && (
                <span
                  className={`${styles.pillNivel} ${
                    styles[
                      NIVEL_CLASSE[ocorrenciaSelecionada.nivel]
                    ] || ""
                  }`}
                >
                  {ocorrenciaSelecionada.nivel}
                </span>
              )}

              {categorias.map((categoria, index) => {
                const texto =
                  typeof categoria === "object"
                    ? categoria.valor
                    : categoria;

                return texto ? (
                  <span
                    key={`${texto}-${index}`}
                    className={styles.pillCategoria}
                  >
                    {texto}
                  </span>
                ) : null;
              })}
            </div>

            {ocorrenciaSelecionada.status && (
              <section className={styles.detalheSecao}>
                <h2>Status</h2>

                <div className={styles.detalheStatus}>
                  <span
                    className={`${styles.dot} ${
                      styles[
                        STATUS_CLASSE[ocorrenciaSelecionada.status]
                      ] || ""
                    }`}
                  />

                  {ocorrenciaSelecionada.status}
                </div>
              </section>
            )}

            {ocorrenciaSelecionada.data && (
              <section className={styles.detalheSecao}>
                <h2>Data</h2>
                <p>
                  {new Date(
                    `${ocorrenciaSelecionada.data.split("T")[0]}T12:00:00`
                  ).toLocaleDateString("pt-BR")}
                </p>
              </section>
            )}

            {ocorrenciaSelecionada.descricao && (
              <section className={styles.detalheSecao}>
                <h2>Descrição</h2>
                <p>{ocorrenciaSelecionada.descricao}</p>
              </section>
            )}

            {ocorrenciaSelecionada.providencias && (
              <section className={styles.detalheSecao}>
                <h2>Providências</h2>
                <p>{ocorrenciaSelecionada.providencias}</p>
              </section>
            )}

            {envolvidos.length > 0 && (
              <section className={styles.detalheSecao}>
                <h2>Envolvidos</h2>

                <div className={styles.listaEnvolvidos}>
                  {envolvidos.map((envolvido) => (
                    <div
                      key={envolvido.id}
                      className={styles.envolvidoItem}
                    >
                      <span>{envolvido.nome}</span>

                      {envolvido.matricula && (
                        <span className={styles.envolvidoInfo}>
                          Matrícula: {envolvido.matricula}
                        </span>
                      )}

                      {envolvido.tipo && (
                        <span className={styles.envolvidoInfo}>
                          {envolvido.tipo}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>
        ) : (
          <>
            <main className={styles.body}>
              <div className={styles.filtros}>
                <select
                  aria-label="Filtrar por status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">Todos os status</option>
                  <option value="Em andamento">Em andamento</option>
                  <option value="Finalizado">Finalizado</option>
                  <option value="Cancelado">Cancelado</option>
                </select>

                <input
                  aria-label="Filtrar por data"
                  type="date"
                  value={dataFiltro}
                  onChange={(e) => setDataFiltro(e.target.value)}
                />

                <select
                  aria-label="Filtrar por tipo de envolvido"
                  value={tipoEnvolvido}
                  onChange={(e) => setTipoEnvolvido(e.target.value)}
                >
                  <option value="">Todos os envolvidos</option>
                  <option value="Aluno">Aluno</option>
                  <option value="Servidor">Servidor</option>
                </select>
              </div>

              {carregando && (
                <p className={styles.estado}>Carregando...</p>
              )}

              {erro && (
                <p className={styles.estadoErro}>
                  Erro ao carregar: {erro}
                </p>
              )}

              {!carregando && !erro && ocorrencias.length === 0 && (
                <p className={styles.estado}>
                  Nenhuma ocorrência registrada.
                </p>
              )}

              {!carregando &&
                !erro &&
                ocorrencias.map((ocorrencia) => {
                  const categorias = parseCategorias(
                    ocorrencia.categorias
                  );

                  const envolvidos = (
                    ocorrencia.ocorrencia_envolvido || []
                  )
                    .map((item) => item.envolvido)
                    .filter(Boolean);

                  return (
                    <article
                      key={ocorrencia.id}
                      className={styles.ocorrenciaCard}
                      onClick={() => visualizarOcorrencia(ocorrencia)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" ||
                          e.key === " "
                        ) {
                          e.preventDefault();
                          visualizarOcorrencia(ocorrencia);
                        }
                      }}
                    >
                      <div className={styles.topo}>
                        <div className={styles.tags}>
                          <span
                            className={`${styles.pillNivel} ${
                              styles[
                                NIVEL_CLASSE[ocorrencia.nivel]
                              ] || ""
                            }`}
                          >
                            {ocorrencia.nivel}
                          </span>

                          {categorias.map((categoria, index) => {
                            const texto =
                              typeof categoria === "object"
                                ? categoria.valor
                                : categoria;

                            return texto ? (
                              <span
                                key={`${texto}-${index}`}
                                className={styles.pillCategoria}
                              >
                                {texto}
                              </span>
                            ) : null;
                          })}
                        </div>

                        <div
                          className={styles.statusWrapper}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span
                            className={`${styles.dot} ${
                              styles[
                                STATUS_CLASSE[ocorrencia.status]
                              ] || ""
                            }`}
                          />

                          <span className={styles.statusTexto}>
                            {ocorrencia.status}
                          </span>

                          <div className={styles.menuWrapper}>
                            <button
                              type="button"
                              className={styles.menu}
                              onClick={() =>
                                setMenuAberto(
                                  menuAberto === ocorrencia.id
                                    ? null
                                    : ocorrencia.id
                                )
                              }
                            >
                              ⋮
                            </button>

                            {menuAberto === ocorrencia.id && (
                              <div className={styles.menuDropdown}>
                                <button
                                  type="button"
                                  className={styles.menuEditar}
                                  onClick={() => {
                                    setMenuAberto(null);
                                    router.push(
                                      `/registrar-ocorrencia?id=${ocorrencia.id}`
                                    );
                                  }}
                                >
                                  ✎ Editar
                                </button>

                                <button
                                  type="button"
                                  className={styles.menuExcluir}
                                  onClick={() =>
                                    excluirOcorrencia(ocorrencia.id)
                                  }
                                >
                                  🗑 Excluir
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <p className={styles.descricao}>
                        {ocorrencia.descricao ||
                          "Descrição da ocorrência..."}
                      </p>

                      <div className={styles.providenciasBox}>
                        <span className={styles.providenciasTitulo}>
                          Providências
                        </span>

                        <p className={styles.providenciasTexto}>
                          {ocorrencia.providencias ||
                            "Nenhuma providência registrada."}
                        </p>
                      </div>

                      <div className={styles.rodape}>
                        <span className={styles.envolvidos}>
                          <IconeEnvolvidos />

                          <span>
                            {envolvidos.length
                              ? envolvidos
                                  .map(
                                    (envolvido) =>
                                      `${envolvido.nome} (${envolvido.matricula})`
                                  )
                                  .join(", ")
                              : "Envolvidos..."}
                          </span>
                        </span>

                        <span className={styles.data}>
                          {formatarData(ocorrencia.data)}
                        </span>
                      </div>
                    </article>
                  );
                })}
            </main>

            <footer className={styles.footer}>
              {!carregando && !erro && (
                <span>Registros: {ocorrencias.length}</span>
              )}

              <Link
                href="/registrar-ocorrencia"
                className={styles.botaoRegistrar}
              >
                Registrar ocorrência
                <span>+</span>
              </Link>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
