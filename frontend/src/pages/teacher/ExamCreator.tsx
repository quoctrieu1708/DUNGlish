import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2, Save, LayoutTemplate, Volume2, Link as LinkIcon, MoveVertical, AlertCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { QuestionType, CreateQuestionRequest } from '../../types';
import { examApi } from '../../api/examApi';
import { toast } from '../../store/toastStore';

const ExamCreator = () => {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(45);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [shuffle, setShuffle] = useState(false);
  const [questions, setQuestions] = useState<CreateQuestionRequest[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const addQuestion = (type: QuestionType) => {
    setQuestions([
      ...questions,
      {
        content: '',
        type,
        points: 1,
        orderIndex: questions.length,
        options: (type === 'MULTIPLE_CHOICE' || type === 'LISTENING') 
          ? [
              { content: '', isCorrect: true, orderIndex: 0 },
              { content: '', isCorrect: false, orderIndex: 1 },
              { content: '', isCorrect: false, orderIndex: 2 },
              { content: '', isCorrect: false, orderIndex: 3 }
            ] 
          : undefined,
        matchingPairs: type === 'MATCHING' 
          ? [
              { leftItem: '', rightItem: '' },
              { leftItem: '', rightItem: '' }
            ] 
          : undefined,
        orderingItems: type === 'ORDERING' 
          ? [
              { content: '', correctPosition: 1 },
              { content: '', correctPosition: 2 },
              { content: '', correctPosition: 3 }
            ] 
          : undefined,
        correctAnswer: type === 'FILL_IN_BLANK' ? '' : undefined,
        audioFilePath: type === 'LISTENING' ? '' : undefined
      }
    ]);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const updateQuestion = (index: number, data: Partial<CreateQuestionRequest>) => {
    const newQs = [...questions];
    newQs[index] = { ...newQs[index], ...data };
    setQuestions(newQs);
  };

  const handleSaveExam = async () => {
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('Vui lòng nhập tiêu đề bài kiểm tra.');
      return;
    }
    if (duration <= 0) {
      setErrorMsg('Thời lượng bài kiểm tra phải lớn hơn 0.');
      return;
    }
    if (questions.length === 0) {
      setErrorMsg('Vui lòng thêm ít nhất 1 câu hỏi vào đề thi.');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.content.trim()) {
        setErrorMsg(`Câu hỏi số ${i + 1} chưa có nội dung.`);
        return;
      }
    }

    const totalPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 1), 0);
    const sTime = startTime ? new Date(startTime).toISOString() : new Date().toISOString();
    const eTime = endTime ? new Date(endTime).toISOString() : new Date(Date.now() + 14 * 86400000).toISOString();

    setIsSubmitting(true);
    try {
      await examApi.createExam({
        title,
        description,
        classroomId: Number(classId),
        durationMinutes: duration,
        startTime: sTime,
        endTime: eTime,
        totalPoints,
        shuffleQuestions: shuffle,
        questions
      });
      toast.success('Tạo đề thi thành công!');
      navigate('/teacher/exams');
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi tạo đề thi.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderQuestionBuilder = (q: CreateQuestionRequest, index: number) => {
    return (
      <Card key={index} className="mb-4 border-l-4 border-l-primary-500">
        <div className="flex justify-between items-start mb-4">
          <Badge type={q.type} />
          <div className="flex items-center gap-2">
            <Input 
              type="number" 
              min={1}
              value={q.points} 
              onChange={(e) => updateQuestion(index, { points: Number(e.target.value) })}
              className="w-20 h-8 text-sm"
            />
            <span className="text-sm text-slate-500">Điểm</span>
            <Button variant="ghost" size="sm" onClick={() => removeQuestion(index)}>
              <Trash2 className="w-4 h-4 text-danger-500" />
            </Button>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 mb-1">Nội dung câu hỏi</label>
          <textarea
            className="w-full border-slate-300 border rounded-xl p-3 h-24 bg-white focus:ring-2 focus:ring-primary-500 outline-none resize-y text-sm"
            value={q.content}
            onChange={(e) => updateQuestion(index, { content: e.target.value })}
            placeholder="Nhập nội dung câu hỏi..."
          />
        </div>

        {/* MULTIPLE CHOICE & LISTENING OPTIONS */}
        {(q.type === 'MULTIPLE_CHOICE' || q.type === 'LISTENING') && (
          <div className="space-y-3">
            {q.type === 'LISTENING' && (
              <div className="p-3 bg-sky-50 rounded-xl border border-sky-200 mb-3">
                <div className="flex items-center gap-2 text-sky-800 text-sm font-medium mb-1">
                  <Volume2 className="w-4 h-4" /> Đường dẫn âm thanh (Audio URL):
                </div>
                <Input 
                  placeholder="https://... hoặc /audios/test1.mp3" 
                  value={q.audioFilePath || ''}
                  onChange={(e) => updateQuestion(index, { audioFilePath: e.target.value })}
                />
              </div>
            )}

            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Các lựa chọn (Tích chọn đáp án đúng):
            </label>
            {q.options?.map((opt, oIdx) => (
              <div key={oIdx} className="flex items-center gap-3">
                <input 
                  type="radio" 
                  name={`mc-${index}`} 
                  checked={opt.isCorrect}
                  onChange={() => {
                    const newOpts = q.options?.map((o, i) => ({ ...o, isCorrect: i === oIdx }));
                    updateQuestion(index, { options: newOpts });
                  }}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                />
                <Input 
                  value={opt.content}
                  onChange={(e) => {
                    const newOpts = [...(q.options || [])];
                    newOpts[oIdx].content = e.target.value;
                    updateQuestion(index, { options: newOpts });
                  }}
                  className="flex-1"
                  placeholder={`Lựa chọn ${String.fromCharCode(65 + oIdx)}`}
                />
                {q.options && q.options.length > 2 && (
                  <Button variant="ghost" size="sm" onClick={() => {
                    const newOpts = q.options?.filter((_, i) => i !== oIdx);
                    updateQuestion(index, { options: newOpts });
                  }}>
                    <Trash2 className="w-4 h-4 text-slate-400" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => {
              updateQuestion(index, { options: [...(q.options || []), { content: '', isCorrect: false, orderIndex: q.options?.length || 0 }] });
            }}>
              + Thêm lựa chọn
            </Button>
          </div>
        )}

        {/* ESSAY */}
        {q.type === 'ESSAY' && (
          <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-purple-800 text-xs">
            Học sinh sẽ nhập câu trả lời tự luận trực tiếp trong quá trình làm bài. Bài làm sẽ được giáo viên chấm điểm thủ công tại mục Chấm thi.
          </div>
        )}

        {/* FILL IN THE BLANK */}
        {q.type === 'FILL_IN_BLANK' && (
          <div className="mt-4">
            <Input 
              label="Đáp án chính xác (tự động chấm điểm)" 
              value={q.correctAnswer || ''}
              onChange={(e) => updateQuestion(index, { correctAnswer: e.target.value })}
              placeholder="Nhập từ hoặc cụm từ chính xác..."
            />
            <p className="text-xs text-slate-500 mt-1">Gợi ý: Sử dụng ___ trong nội dung câu hỏi để tạo vị trí ô trống.</p>
          </div>
        )}

        {/* MATCHING */}
        {q.type === 'MATCHING' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 text-sm font-medium">
              <LinkIcon className="w-4 h-4" /> Các cặp nối đúng (Vế trái - Vế phải):
            </div>
            {q.matchingPairs?.map((pair, pIdx) => (
              <div key={pIdx} className="flex items-center gap-3">
                <Input 
                  placeholder={`Cột trái ${pIdx + 1}`}
                  value={pair.leftItem}
                  onChange={(e) => {
                    const newPairs = [...(q.matchingPairs || [])];
                    newPairs[pIdx].leftItem = e.target.value;
                    updateQuestion(index, { matchingPairs: newPairs });
                  }}
                  className="flex-1"
                />
                <span className="text-slate-400 font-bold">⇄</span>
                <Input 
                  placeholder={`Cột phải ${pIdx + 1}`}
                  value={pair.rightItem}
                  onChange={(e) => {
                    const newPairs = [...(q.matchingPairs || [])];
                    newPairs[pIdx].rightItem = e.target.value;
                    updateQuestion(index, { matchingPairs: newPairs });
                  }}
                  className="flex-1"
                />
                {q.matchingPairs && q.matchingPairs.length > 2 && (
                  <Button variant="ghost" size="sm" onClick={() => {
                    const newPairs = q.matchingPairs?.filter((_, i) => i !== pIdx);
                    updateQuestion(index, { matchingPairs: newPairs });
                  }}>
                    <Trash2 className="w-4 h-4 text-slate-400" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => {
              updateQuestion(index, { matchingPairs: [...(q.matchingPairs || []), { leftItem: '', rightItem: '' }] });
            }}>
              + Thêm cặp nối
            </Button>
          </div>
        )}

        {/* ORDERING */}
        {q.type === 'ORDERING' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-pink-800 text-sm font-medium">
              <MoveVertical className="w-4 h-4" /> Thứ tự chính xác của các câu/từ:
            </div>
            {q.orderingItems?.map((item, oIdx) => (
              <div key={oIdx} className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-pink-100 text-pink-700 font-bold flex items-center justify-center text-sm shrink-0">
                  {item.correctPosition || oIdx + 1}
                </span>
                <Input 
                  placeholder={`Mục thứ ${oIdx + 1}`}
                  value={item.content}
                  onChange={(e) => {
                    const newItems = [...(q.orderingItems || [])];
                    newItems[oIdx].content = e.target.value;
                    newItems[oIdx].correctPosition = oIdx + 1;
                    updateQuestion(index, { orderingItems: newItems });
                  }}
                  className="flex-1"
                />
                {q.orderingItems && q.orderingItems.length > 2 && (
                  <Button variant="ghost" size="sm" onClick={() => {
                    const newItems = q.orderingItems?.filter((_, i) => i !== oIdx);
                    updateQuestion(index, { orderingItems: newItems });
                  }}>
                    <Trash2 className="w-4 h-4 text-slate-400" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => {
              const currentLen = q.orderingItems?.length || 0;
              updateQuestion(index, { orderingItems: [...(q.orderingItems || []), { content: '', correctPosition: currentLen + 1 }] });
            }}>
              + Thêm mục sắp xếp
            </Button>
          </div>
        )}
      </Card>
    );
  };

  const Badge = ({ type }: { type: QuestionType }) => {
    const labels: Record<QuestionType, string> = {
      MULTIPLE_CHOICE: 'Trắc nghiệm',
      ESSAY: 'Tự luận',
      FILL_IN_BLANK: 'Điền từ',
      MATCHING: 'Nối cặp từ',
      ORDERING: 'Sắp xếp thứ tự',
      LISTENING: 'Nghe hiểu',
    };
    const colors: Record<QuestionType, string> = {
      MULTIPLE_CHOICE: 'bg-blue-100 text-blue-700',
      ESSAY: 'bg-purple-100 text-purple-700',
      FILL_IN_BLANK: 'bg-amber-100 text-amber-700',
      MATCHING: 'bg-emerald-100 text-emerald-700',
      ORDERING: 'bg-pink-100 text-pink-700',
      LISTENING: 'bg-sky-100 text-sky-700',
    };
    return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${colors[type]}`}>{labels[type]}</span>;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tạo đề thi mới</h1>
          <p className="text-sm text-slate-500">Soạn thảo các câu hỏi và thiết lập thời lượng làm bài</p>
        </div>
        <div className="flex gap-3">
          <Button variant="ghost" onClick={() => navigate(-1)}>Hủy bỏ</Button>
          <Button leftIcon={<Save className="w-4 h-4" />} onClick={handleSaveExam} isLoading={isSubmitting}>
            Lưu đề thi
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-xl flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <Input label="Tiêu đề bài kiểm tra" value={title} onChange={e => setTitle(e.target.value)} required />
          </div>
          <div className="md:col-span-2">
            <Input label="Mô tả / Hướng dẫn làm bài" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          <Input label="Thời lượng làm bài (phút)" type="number" min={1} value={duration} onChange={e => setDuration(Number(e.target.value))} required />
          <div className="flex items-center mt-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={shuffle} onChange={e => setShuffle(e.target.checked)} className="w-5 h-5 text-primary-600 rounded border-slate-300" />
              <span className="text-slate-700 font-medium text-sm">Xáo trộn câu hỏi khi học sinh làm bài</span>
            </label>
          </div>
          <Input label="Thời gian bắt đầu mở thi (tùy chọn)" type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)} />
          <Input label="Hạn chót đóng thi (tùy chọn)" type="datetime-local" value={endTime} onChange={e => setEndTime(e.target.value)} />
        </div>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Danh sách câu hỏi ({questions.length})</h2>
          <div className="relative group">
            <Button leftIcon={<Plus className="w-4 h-4" />}>
              + Thêm câu hỏi
            </Button>
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20">
              <div className="p-2 flex flex-col gap-1">
                <button onClick={() => addQuestion('MULTIPLE_CHOICE')} className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg">Trắc nghiệm (Multiple Choice)</button>
                <button onClick={() => addQuestion('ESSAY')} className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg">Tự luận (Essay)</button>
                <button onClick={() => addQuestion('FILL_IN_BLANK')} className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg">Điền từ (Fill in the Blank)</button>
                <button onClick={() => addQuestion('MATCHING')} className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg">Nối cặp từ (Matching)</button>
                <button onClick={() => addQuestion('ORDERING')} className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg">Sắp xếp câu (Ordering)</button>
                <button onClick={() => addQuestion('LISTENING')} className="text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg">Nghe hiểu (Listening)</button>
              </div>
            </div>
          </div>
        </div>

        {questions.length === 0 ? (
          <div className="p-12 border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center justify-center text-slate-500 bg-slate-50">
            <LayoutTemplate className="w-12 h-12 mb-3 text-slate-300" />
            <p className="font-medium text-slate-700 mb-1">Chưa có câu hỏi nào</p>
            <p className="text-xs text-slate-400">Bấm nút "+ Thêm câu hỏi" phía trên để thêm câu hỏi vào đề thi.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((q, i) => renderQuestionBuilder(q, i))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExamCreator;
