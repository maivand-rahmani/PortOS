"use client";

import { useState } from "react";

import { cn } from "@/shared/lib";
import { BackButton, Button, Segmented } from "@/shared/ui/mac";

import { date } from "../model/format";
import { makeQuestions, type Question } from "../model/game";
import type { Strings } from "../model/strings";
import type { Lang, Period } from "../model/types";
import type { Message } from "../model/types";
import { inPeriod } from "../model/stats/analyze";

type Props = { messages: Message[]; period: Period; lang: Lang; text: Strings; onBack: () => void };

const PER_PLAYER = 5;

export function Game({ messages, period, lang, text, onBack }: Props) {
  const [players, setPlayers] = useState("1");
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [tooFew, setTooFew] = useState(false);
  const count = Number(players);
  const question = questions?.[turn];

  const start = () => {
    const next = makeQuestions(inPeriod(messages, period), Math.max(10, count * PER_PLAYER));

    setTooFew(next.length === 0);
    if (next.length === 0) return;

    setQuestions(next);
    setScores(Array<number>(count).fill(0));
    setTurn(0);
    setPicked(null);
  };

  const answer = (choice: string) => {
    setPicked(choice);

    if (choice === question?.answer) {
      setScores((current) => current.map((score, player) => score + (player === turn % count ? 1 : 0)));
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-md flex-col gap-4 px-5 pb-8 pt-12">
        <BackButton label={text.back} onClick={onBack} />
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[24px] font-bold">{text.who}</h1>
          <Button className="@max-xl:hidden" onClick={onBack}>
            {text.back}
          </Button>
        </div>

        {!questions && (
          <>
            <p className="text-mac-secondary">{text.gameIntro}</p>
            <p className="font-medium">{text.players}</p>
            <Segmented
              label={text.players}
              value={players}
              options={["1", "2", "3", "4", "5", "6"].map((value) => ({ value, label: value }))}
              onChange={setPlayers}
            />
            <Button variant="primary" className="h-11 text-[15px]" onClick={start}>
              {text.start}
            </Button>
            {tooFew && (
              <p role="alert" className="text-status-error">
                {text.tooFew}
              </p>
            )}
          </>
        )}

        {question && (
          <>
            <p className="text-mac-secondary tabular-nums">
              {turn + 1} / {questions.length}
              {count > 1 && ` · ${text.player} ${(turn % count) + 1}`}
            </p>
            <figure className="rounded-3xl bg-mac-fill p-5">
              <blockquote className="whitespace-pre-wrap break-words text-[20px] font-semibold leading-snug">
                {question.text}
              </blockquote>
              <figcaption className="mt-2 text-mac-tertiary">{date(lang, question.at)}</figcaption>
            </figure>
            <div className="grid grid-cols-2 gap-2">
              {question.choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => answer(choice)}
                  className={cn(
                    "min-h-12 truncate rounded-2xl bg-mac-control px-3 text-[15px] font-medium shadow-control focus-visible:outline-2 focus-visible:outline-accent",
                    picked !== null && choice === question.answer && "bg-status-ok text-white",
                    picked === choice && choice !== question.answer && "bg-status-error text-white",
                  )}
                >
                  {choice}
                </button>
              ))}
            </div>
            {picked !== null && (
              <>
                <p role="status" className="text-center text-[17px] font-semibold">
                  {picked === question.answer ? text.right : `${text.wrong} ${question.answer}`}
                </p>
                <Button
                  variant="primary"
                  className="h-11 text-[15px]"
                  onClick={() => {
                    setTurn(turn + 1);
                    setPicked(null);
                  }}
                >
                  {text.nextQuestion}
                </Button>
              </>
            )}
          </>
        )}

        {questions && !question && (
          <>
            <h2 className="text-[20px] font-bold">{text.results}</h2>
            <ul className="overflow-hidden rounded-mac-window bg-mac-fill">
              {scores
                .map((score, player) => ({ score, player }))
                .sort((left, right) => right.score - left.score)
                .map(({ score, player }) => (
                  <li key={player} className="flex justify-between border-b border-mac-separator px-4 py-3 text-[17px] last:border-0">
                    <span>
                      {text.player} {player + 1}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {score} / {questions.filter((_, position) => position % count === player).length}
                    </span>
                  </li>
                ))}
            </ul>
            <Button variant="primary" className="h-11 text-[15px]" onClick={() => setQuestions(null)}>
              {text.replay}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
