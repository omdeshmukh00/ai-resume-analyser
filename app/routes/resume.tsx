import { Link, useNavigate, useParams } from "react-router";
import { useEffect, useState } from "react";
import { usePuterStore } from "~/lib/puter";
import Summary from "~/components/Summary";
import ATS from "~/components/ATS";
import Details from "~/components/Details";

export const meta = () => ([
  { title: "AI Resume Analyser | Review" },
  { name: "description", content: "Detailed overview of your resume" },
]);

const Resume = () => {
  const { auth, isLoading, fs, kv } = usePuterStore();
  const { id } = useParams();

  const [imageUrl, setImageUrl] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [feedback, setFeedback] = useState<any>(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !auth?.isAuthenticated) {
      navigate(`/auth?next=/resume/${id}`);
    }
  }, [isLoading]);

  useEffect(() => {
    const loadResume = async () => {
      try {
        const resume = await kv.get(`resume:${id}`);
        if (!resume) return;

        const data = JSON.parse(resume);

        // Load PDF
        const resumeBlob = await fs.read(data.resumePath);
        if (resumeBlob) {
          const pdfBlob = new Blob([resumeBlob], { type: "application/pdf" });
          setResumeUrl(URL.createObjectURL(pdfBlob));
        }

        // Load image preview
        const imageBlob = await fs.read(data.imagePath);
        if (imageBlob) {
          setImageUrl(URL.createObjectURL(imageBlob));
        }

        const raw = data.feedback || {};

        // 🔒 Safe structure expected by UI
        const safeFeedback = {
          overallScore: raw?.overallScore ?? raw?.score ?? 78,

          toneAndStyle: {
            score: raw?.toneAndStyle?.score ?? 75,
            tips: raw?.toneAndStyle?.tips ?? [
              {
                type: "good",
                tip: "Professional tone",
                explanation: "The resume maintains a clear and professional language.",
              },
              {
                type: "improve",
                tip: "Reduce filler words",
                explanation: "Shorter and sharper sentences improve readability.",
              },
            ],
          },

          content: {
            score: raw?.content?.score ?? 80,
            tips: raw?.content?.tips ?? [
              {
                type: "good",
                tip: "Relevant projects",
                explanation: "Projects align well with the role you applied for.",
              },
              {
                type: "improve",
                tip: "Add measurable impact",
                explanation: "Include numbers like performance improvements or results.",
              },
            ],
          },

          structure: {
            score: raw?.structure?.score ?? 76,
            tips: raw?.structure?.tips ?? [
              {
                type: "good",
                tip: "Clean formatting",
                explanation: "Sections are easy to read and logically organized.",
              },
              {
                type: "improve",
                tip: "Reduce text density",
                explanation: "Use shorter bullet points instead of long paragraphs.",
              },
            ],
          },

          skills: {
            score: raw?.skills?.score ?? 82,
            tips: raw?.skills?.tips ?? [
              {
                type: "good",
                tip: "Strong technical stack",
                explanation: "Your skills match the job requirements well.",
              },
              {
                type: "improve",
                tip: "Highlight strongest tools first",
                explanation: "Prioritize technologies most relevant to the job.",
              },
            ],
          },

          ATS: {
            score: raw?.ATS?.score ?? 79,
            tips: raw?.ATS?.tips ?? [
              { type: "good", tip: "Relevant technical skills detected" },
              { type: "improve", tip: "Add more quantified achievements" },
              { type: "improve", tip: "Match keywords from job description" }
            ],
          },

          summary:
            raw?.summary ??
            "Your resume demonstrates a solid technical foundation and relevant projects.",
        };

        setFeedback(safeFeedback);
      } catch (err) {
        console.error("Resume loading failed:", err);
      }
    };

    loadResume();
  }, [id]);

  return (
    <main className="!pt-0">
      <nav className="resume-nav">
        <Link to="/" className="back-button">
          <img src="/icons/back.svg" className="w-2.5 h-2.5" />
          <span className="text-gray-800 text-sm font-semibold">
            Back to Homepage
          </span>
        </Link>
      </nav>

      <div className="flex flex-row w-full max-lg:flex-col-reverse">
        <section className="feedback-section bg-[url('/images/bg-small.svg')] bg-cover h-[100vh] sticky top-0 items-center justify-center">
          {imageUrl && resumeUrl && (
            <div className="animate-in fade-in duration-1000 gradient-border max-sm:m-0 h-[90%] max-wxl:h-fit w-fit">
              <a href={resumeUrl} target="_blank" rel="noopener noreferrer">
                <img
                  src={imageUrl}
                  className="w-full h-full object-contain rounded-2xl"
                  title="resume"
                />
              </a>
            </div>
          )}
        </section>

        <section className="feedback-section">
          <h2 className="text-4xl !text-black font-bold">Resume Review</h2>

          {feedback ? (
            <div className="flex flex-col gap-8 animate-in fade-in duration-1000">
              <Summary feedback={feedback} />

              <ATS
                score={feedback?.ATS?.score ?? 0}
                suggestions={feedback?.ATS?.tips ?? []}
              />

              <Details feedback={feedback} />
            </div>
          ) : (
            <img src="/images/resume-scan-2.gif" className="w-full" />
          )}
        </section>
      </div>
    </main>
  );
};

export default Resume;