
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabaseClient";
import styles from "./page.module.css";

function formatarData(data) {
  if (!data) return "";

  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function IconeSino() {
  return (
    <svg
      className={styles.iconeSino}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </svg>
  );
}

export default function Notificacoes() {
  const [notificacoes, setNotificacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function buscarNotificacoes() {
      setCarregando(true);
      setErro("");

      const { data, error } = await supabase
        .from("notificacoes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setErro(error.message);
      } else {
        setNotificacoes(data || []);
      }

      setCarregando(false);
    }

    buscarNotificacoes();
  }, []);

  function obterTitulo(notificacao) {
    if (notificacao.titulo) return notificacao.titulo;

    if (notificacao.tipo === "INSERT") return "Nova ocorrência";
    if (notificacao.tipo === "UPDATE") return "Ocorrência editada";
    if (notificacao.tipo === "DELETE") return "Ocorrência excluída";

    return "Notificação";
  }

  function permiteVisualizacao(tipo) {
    return tipo === "INSERT" || tipo === "UPDATE";
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.card}>
        <header className={styles.header}>
          <Link
            href="/ocorrencias"
            className={styles.backButton}
            aria-label="Voltar para ocorrências"
          >
            ←
          </Link>

          <h1>Notificações</h1>

          <span className={styles.headerSpacer}></span>
        </header>

        <main className={styles.body}>
          {carregando && (
            <p className={styles.estado}>Carregando notificações...</p>
          )}

          {erro && (
            <p className={styles.estadoErro}>
              Erro ao carregar notificações: {erro}
            </p>
          )}

          {!carregando && !erro && notificacoes.length === 0 && (
            <p className={styles.estado}>
              Nenhuma notificação enviada.
            </p>
          )}

          {!carregando &&
            !erro &&
            notificacoes.map((notificacao) => {
              const conteudo = (
                <>
                  <IconeSino />

                  <div className={styles.conteudoNotificacao}>
                    <span className={styles.tituloNotificacao}>
                      {obterTitulo(notificacao)}
                    </span>

                    <span className={styles.dataNotificacao}>
                      {formatarData(notificacao.created_at)}
                    </span>
                  </div>
                </>
              );

              return permiteVisualizacao(notificacao.tipo) ? (
                <Link
                  key={notificacao.id}
                  href={`/ocorrencias?visualizar=${encodeURIComponent(
                    notificacao.ocorrencia_id
                  )}`}
                  className={styles.notificacao}
                >
                  {conteudo}
                </Link>
              ) : (
                <div
                  key={notificacao.id}
                  className={styles.notificacao}
                >
                  {conteudo}
                </div>
              );
            })}
        </main>
      </div>
    </div>
  );
}
