"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase, type Faq } from "@/lib/supabase";
import { prepareFaqs, findBestMatch } from "@/lib/search";

interface Message {
  id: string;
  role: "user" | "bot";
  text: string;
  category?: string | null;
}

const SUGGESTIONS = [
  "¿Duele la micropigmentación?",
  "¿Cómo reservo mi cita?",
  "¿Cuánto cuesta el retoque?",
  "¿Dónde están ubicados?",
];

function uid() {
  return Math.random().toString(36).slice(2);
}

export default function ChatPage() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const { data, error } = await supabase
          .from("faqs")
          .select("*")
          .order("created_at", { ascending: true });
        if (!error && data) setFaqs(data as Faq[]);
        if (error) setErrorMsg("No pudimos cargar las preguntas frecuentes.");
      } catch {
        setErrorMsg("No pudimos conectar con la base de datos.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pendingQuestion]);

  const prepared = useMemo(() => prepareFaqs(faqs), [faqs]);

  function ask(text: string) {
    const question = text.trim();
    if (!question) return;

    setMessages((prev) => [
      ...prev,
      { id: uid(), role: "user", text: question },
    ]);
    setInput("");
    setPendingQuestion(null);
    setErrorMsg(null);

    const best = findBestMatch(question, prepared);

    if (best) {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "bot",
          text: best.answer,
          category: best.category,
        },
      ]);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: uid(),
          role: "bot",
          text: "No tengo esa respuesta en mi base de datos todavía. Si quieres, dejanos la respuesta correcta más abajo y la usaré para ayudar a la próxima persona que pregunte lo mismo.",
        },
      ]);
      setPendingQuestion(question);
    }
  }

  async function submitAnswer() {
    const answer = answerDraft.trim();
    if (!answer || !pendingQuestion) return;
    setSubmitting(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from("faqs")
      .insert({
        category: null,
        question: pendingQuestion,
        answer,
        source: "user_submitted",
      })
      .select()
      .single();

    setSubmitting(false);

    if (error || !data) {
      setErrorMsg("No pudimos guardar la respuesta. Probá de nuevo en un momento.");
      return;
    }

    setFaqs((prev) => [...prev, data as Faq]);
    setMessages((prev) => [
      ...prev,
      {
        id: uid(),
        role: "bot",
        text: "¡Gracias! Ya guardé esa respuesta para la próxima vez 🤍",
      },
    ]);
    setPendingQuestion(null);
    setAnswerDraft("");
  }

  return (
    <div className="flex h-screen w-full flex-col bg-background">
      <header className="shrink-0 border-b border-brand-light bg-white px-4 py-3">
        <h1 className="text-base font-semibold text-brand-dark">
          Chanti Brows · Preguntas frecuentes
        </h1>
        <p className="text-xs text-neutral-500">
          Preguntame lo que quieras saber, con tus propias palabras
        </p>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <p className="text-sm text-neutral-400">Cargando...</p>
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col gap-3">
            {errorMsg && messages.length === 0 && !pendingQuestion && (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">
                {errorMsg}
              </div>
            )}
            {messages.length === 0 && (
              <div className="rounded-2xl bg-brand-light px-4 py-3 text-sm text-neutral-700">
                ¡Hola! 🤍 Soy el asistente de Chanti Brows. Podés preguntarme
                sobre micropigmentación, laminado, extensiones, precios,
                reservas y más.
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${
                    m.role === "user"
                      ? "bg-brand text-white"
                      : "bg-white border border-brand-light text-neutral-800"
                  }`}
                >
                  {m.text}
                  {m.category && (
                    <div className="mt-1 text-[11px] uppercase tracking-wide text-brand-dark/60">
                      {m.category}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {pendingQuestion && (
              <div className="rounded-2xl border border-dashed border-brand px-4 py-3">
                <p className="mb-2 text-xs text-neutral-500">
                  Tu pregunta:{" "}
                  <span className="italic">&quot;{pendingQuestion}&quot;</span>
                </p>
                <textarea
                  value={answerDraft}
                  onChange={(e) => setAnswerDraft(e.target.value)}
                  placeholder="Escribí la respuesta correcta..."
                  rows={3}
                  className="w-full resize-none rounded-lg border border-neutral-200 p-2 text-sm outline-none focus:border-brand"
                />
                <div className="mt-2 flex items-center gap-2">
                  <button
                    onClick={submitAnswer}
                    disabled={submitting || !answerDraft.trim()}
                    className="rounded-lg bg-brand px-3 py-1.5 text-sm text-white disabled:opacity-40"
                  >
                    {submitting ? "Guardando..." : "Guardar respuesta"}
                  </button>
                  <button
                    onClick={() => {
                      setPendingQuestion(null);
                      setAnswerDraft("");
                    }}
                    className="text-sm text-neutral-400"
                  >
                    Cancelar
                  </button>
                </div>
                {errorMsg && (
                  <p className="mt-2 text-xs text-red-500">{errorMsg}</p>
                )}
              </div>
            )}

            {messages.length === 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => ask(s)}
                    className="rounded-full border border-brand-light bg-white px-3 py-1.5 text-xs text-brand-dark hover:bg-brand-light"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </main>

      <footer className="shrink-0 border-t border-brand-light bg-white p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="mx-auto flex max-w-2xl gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribí tu pregunta..."
            className="flex-1 rounded-full border border-neutral-200 px-4 py-2 text-sm outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-full bg-brand px-4 py-2 text-sm text-white disabled:opacity-40"
          >
            Enviar
          </button>
        </form>
      </footer>
    </div>
  );
}
