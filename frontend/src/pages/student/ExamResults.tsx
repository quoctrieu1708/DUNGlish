import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle, XCircle, Award, ChevronLeft, Clock, MessageSquare, AlertCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { examApi } from '../../api/examApi';
import { Submission } from '../../types';
import { formatDateTime } from '../../utils/formatters';

const ExamResults = () => {
  const { submissionId } = useParams<{ submissionId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (submissionId) {
      loadSubmission(Number(submissionId));
    }
  }, [submissionId]);

  const loadSubmission = async (sId: number) => {
    setIsLoading(true);
    try {
      const data = await examApi.getSubmission(sId);
      setSubmission(data);
    } catch (err) {
      console.error('Failed to load submission details', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !submission) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="h-8 w-40 bg-purple-100/60 rounded-lg animate-pulse" />
        <div className="h-80 bg-slate-100/80 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const isGraded = submission.status === 'GRADED';
  const score = submission.totalScore ?? 0;
  const maxScore = submission.maxScore || 100;
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      <Button variant="ghost" onClick={() => navigate('/student/exams')} className="-ml-4 mb-2">
        <ChevronLeft className="w-5 h-5 mr-1" /> Danh sách bài kiểm tra
      </Button>

      <Card className="text-center overflow-hidden border-none p-0 shadow-lg">
        <div className="bg-gradient-to-r from-primary-600 to-indigo-600 p-8 text-white">
          <Award className="w-16 h-16 mx-auto mb-4 text-amber-300" />
          <h1 className="text-2xl font-bold mb-2">Kết quả bài kiểm tra</h1>
          <p className="text-primary-100 font-medium">{submission.examTitle}</p>
          <p className="text-xs text-primary-200 mt-1">
            Nộp bài lúc: {submission.submittedAt ? formatDateTime(submission.submittedAt) : 'Chưa ghi nhận'}
          </p>
        </div>

        <div className="p-8 bg-white">
          <div className="flex flex-col items-center justify-center mb-6">
            <div className={`inline-flex flex-col items-center justify-center w-40 h-40 rounded-full border-8 ${isGraded ? 'border-emerald-500 text-emerald-600' : 'border-amber-400 text-amber-600'}`}>
              <span className="text-4xl font-black">{isGraded ? score : '--'}</span>
              <span className="text-sm font-semibold text-slate-400 border-t-2 border-slate-200 mt-2 pt-1 w-16 text-center">
                {maxScore} điểm
              </span>
            </div>
            <div className="mt-3">
              {isGraded ? (
                <Badge variant="success" dot className="text-sm px-3 py-1">
                  Đạt {percentage}% tổng điểm
                </Badge>
              ) : (
                <Badge variant="warning" dot className="text-sm px-3 py-1">
                  Đang chờ giáo viên hoàn tất chấm điểm
                </Badge>
              )}
            </div>
          </div>

          {submission.teacherFeedback && (
            <div className="bg-slate-50 p-4 rounded-2xl text-left border border-slate-200">
              <div className="flex items-center gap-2 text-slate-700 font-semibold text-sm mb-1">
                <MessageSquare className="w-4 h-4 text-primary-500" />
                Nhận xét từ giáo viên:
              </div>
              <p className="text-slate-600 text-sm italic pl-6">
                "{submission.teacherFeedback}"
              </p>
            </div>
          )}
        </div>
      </Card>

      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-800">Chi tiết từng câu hỏi ({submission.answers?.length || 0})</h3>
        
        {(!submission.answers || submission.answers.length === 0) ? (
          <Card className="text-center p-8 text-slate-500">
            Không có thông tin chi tiết câu trả lời.
          </Card>
        ) : (
          submission.answers.map((ans, idx) => {
            const hasScore = ans.score !== null && ans.score !== undefined;
            const isFullScore = hasScore && ans.score === ans.maxScore;

            return (
              <Card 
                key={ans.id || idx}
                className={`border-l-4 ${hasScore ? (isFullScore ? 'border-l-emerald-500' : 'border-l-amber-500') : 'border-l-slate-300'}`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className="text-xs font-bold text-slate-400 mr-2">CÂU {idx + 1}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 rounded">
                      {ans.questionType}
                    </span>
                  </div>
                  {hasScore ? (
                    <span className={`font-bold text-sm px-2.5 py-1 rounded-lg ${isFullScore ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                      {ans.score} / {ans.maxScore} điểm
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded">Chờ chấm</span>
                  )}
                </div>

                <p className="text-base font-medium text-slate-800 mb-3">{ans.questionContent}</p>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-sm space-y-1">
                  <span className="text-xs font-medium text-slate-500 block">Câu trả lời của bạn:</span>
                  <p className="font-semibold text-slate-800">
                    {ans.selectedOptionContent || ans.answerText || ans.matchingAnswerJson || ans.orderingAnswerJson || '(Chưa trả lời)'}
                  </p>
                </div>

                {ans.correctAnswer && (
                  <div className="mt-2 text-xs text-emerald-700 bg-emerald-50 p-2 rounded-lg flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Đáp án đúng: <strong>{ans.correctAnswer}</strong></span>
                  </div>
                )}

                {ans.feedback && (
                  <div className="mt-2 text-xs text-slate-600 italic bg-blue-50/50 p-2 rounded-lg">
                    Góp ý: {ans.feedback}
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ExamResults;
