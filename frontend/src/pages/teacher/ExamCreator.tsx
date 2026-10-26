import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  Plus, Trash2, Save, LayoutTemplate, Volume2, Link as LinkIcon, 
  MoveVertical, AlertCircle, FileText, CheckCircle, HelpCircle, 
  Clock, Award, Shuffle, Sparkles
} from 'lucide-react';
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

  const totalPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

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
        setErrorMsg(`Vui lòng nhập nội dung cho câu hỏi số ${i + 1}.`);
        return;
      }
      if ((q.type === 'MULTIPLE_CHOICE' || q.type === 'LISTENING') && q.options) {
        const hasCorrect = q.options.some(o => o.isCorrect);
        if (!hasCorrect) {
          setErrorMsg(`Câu hỏi số ${i + 1} phải có ít nhất 1 đáp án đúng.`);
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      await examApi.createExam({
        classroomId: Number(classId),
        title,
        description,
        durationMinutes: duration,
        startTime: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
        endTime: endTime ? new Date(endTime).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString(),
        totalPoints: totalPoints || 10,
        shuffleQuestions: shuffle,
        questions: questions.map((q, idx) => ({ ...q, orderIndex: idx }))
      });
      toast.success('Đã tạo và xuất bản đề thi thành công!');
      navigate(`/teacher/classes/${classId}`);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Có lỗi xảy ra khi lưu đề thi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderQuestionBuilder = (q: CreateQuestionRequest, index: number) => {
    return (
      <Card key={index} className="mb-4 border-l-4 border-l-purple-600 rounded-2xl shadow-2xs bg-white">
        <div className="flex justify-between items-start mb-4">
          <Badge type={q.type} />
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Thang điểm:</span>
            <input 
              type="number" 
              min={1}
              value={q.points} 
              onChange={(e) => updateQuestion(index, { points: Number(e.target.value) })}
              className="w-16 h-8 text-sm rounded-lg border border-slate-200 px-2 text-center font-bold text-purple-700 focus:ring-2 focus:ring-purple-500/20"
            />
            <Button variant="ghost" size="sm" onClick={() => removeQuestion(index)} className="text-rose-500 hover:bg-rose-50 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Nội dung câu hỏi {index + 1}
          </label>
          <textarea
            className="w-full border-slate-200 border rounded-xl p-3 h-24 bg-white focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600 outline-none resize-y text-sm font-sans"
            value={q.content}
            onChange={(e) => updateQuestion(index, { content: e.target.value })}
            placeholder="Nhập nội dung đề bài câu hỏi..."
          />
        </div>

        {/* MULTIPLE CHOICE & LISTENING OPTIONS */}
        {(q.type === 'MULTIPLE_CHOICE' || q.type === 'LISTENING') && (
          <div className="space-y-3">
            {q.type === 'LISTENING' && (
              <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-200/80 mb-3">
                <div className="flex items-center gap-2 text-purple-800 text-xs font-bold mb-1.5">
                  <Volume2 className="w-4 h-4" /> Đường dẫn tệp âm thanh (Audio URL):
                </div>
                <Input 
                  placeholder="https://... hoặc /audios/test1.mp3" 
                  value={q.audioFilePath || ''}
                  onChange={(e) => updateQuestion(index, { audioFilePath: e.target.value })}
                />
              </div>
            )}

            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              Các lựa chọn (Tích chọn radio vào đáp án đúng):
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
                  className="w-4 h-4 text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <input 
                  value={opt.content}
                  onChange={(e) => {
                    const newOpts = [...(q.options || [])];
                    newOpts[oIdx].content = e.target.value;
                    updateQuestion(index, { options: newOpts });
                  }}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20"
                  placeholder={`Đáp án ${String.fromCharCode(65 + oIdx)}`}
                />
                {q.options && q.options.length > 2 && (
                  <Button variant="ghost" size="sm" onClick={() => {
                    const newOpts = q.options?.filter((_, i) => i !== oIdx);
                    updateQuestion(index, { options: newOpts });
                  }} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => {
              updateQuestion(index, { options: [...(q.options || []), { content: '', isCorrect: false, orderIndex: q.options?.length || 0 }] });
            }} className="text-purple-700 hover:bg-purple-50 text-xs font-semibold">
              + Thêm lựa chọn đáp án
            </Button>
          </div>
        )}

        {/* ESSAY */}
        {q.type === 'ESSAY' && (
          <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-200/80 text-purple-800 text-xs leading-relaxed">
            Học viên sẽ soạn thảo văn bản tự luận trực tiếp trong phòng thi. Bài làm sẽ được chuyển đến hàng chờ chấm điểm của bạn sau khi nộp.
          </div>
        )}

        {/* FILL IN THE BLANK */}
        {q.type === 'FILL_IN_BLANK' && (
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">Đáp án chính xác (Học sinh phải gõ đúng):</label>
            <input 
              value={q.correctAnswer || ''}
              onChange={(e) => updateQuestion(index, { correctAnswer: e.target.value })}
              placeholder="VD: sustainable development"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
        )}

        {/* MATCHING */}
        {q.type === 'MATCHING' && (
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Các cặp từ tương ứng:</label>
            {q.matchingPairs?.map((pair, pIdx) => (
              <div key={pIdx} className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400 w-5">{pIdx + 1}.</span>
                <input 
                  placeholder="Vế trái (Thuật ngữ)"
                  value={pair.leftItem}
                  onChange={(e) => {
                    const newPairs = [...(q.matchingPairs || [])];
                    newPairs[pIdx].leftItem = e.target.value;
                    updateQuestion(index, { matchingPairs: newPairs });
                  }}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20"
                />
                <span className="text-purple-600 font-bold">➔</span>
                <input 
                  placeholder="Vế phải (Định nghĩa)"
                  value={pair.rightItem}
                  onChange={(e) => {
                    const newPairs = [...(q.matchingPairs || [])];
                    newPairs[pIdx].rightItem = e.target.value;
                    updateQuestion(index, { matchingPairs: newPairs });
                  }}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20"
                />
                {q.matchingPairs && q.matchingPairs.length > 2 && (
                  <Button variant="ghost" size="sm" onClick={() => {
                    const newPairs = q.matchingPairs?.filter((_, i) => i !== pIdx);
                    updateQuestion(index, { matchingPairs: newPairs });
                  }} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => {
              updateQuestion(index, { matchingPairs: [...(q.matchingPairs || []), { leftItem: '', rightItem: '' }] });
            }} className="text-purple-700 hover:bg-purple-50 text-xs font-semibold">
              + Thêm cặp từ nối
            </Button>
          </div>
        )}

        {/* ORDERING */}
        {q.type === 'ORDERING' && (
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Các mục theo đúng thứ tự logic (1 ➔ n):</label>
            {q.orderingItems?.map((item, oIdx) => (
              <div key={oIdx} className="flex items-center gap-3">
                <span className="text-xs font-bold text-purple-700 bg-purple-50 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-purple-200">
                  {oIdx + 1}
                </span>
                <input 
                  placeholder={`Nội dung mục thứ ${oIdx + 1}`}
                  value={item.content}
                  onChange={(e) => {
                    const newItems = [...(q.orderingItems || [])];
                    newItems[oIdx].content = e.target.value;
                    updateQuestion(index, { orderingItems: newItems });
                  }}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-purple-600 focus:ring-2 focus:ring-purple-500/20"
                />
                {q.orderingItems && q.orderingItems.length > 2 && (
                  <Button variant="ghost" size="sm" onClick={() => {
                    const newItems = q.orderingItems?.filter((_, i) => i !== oIdx);
                    updateQuestion(index, { orderingItems: newItems });
                  }} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={() => {
              const currentLen = q.orderingItems?.length || 0;
              updateQuestion(index, { orderingItems: [...(q.orderingItems || []), { content: '', correctPosition: currentLen + 1 }] });
            }} className="text-purple-700 hover:bg-purple-50 text-xs font-semibold">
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
    return <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${colors[type]}`}>{labels[type]}</span>;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-purple-700 uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Trình Soạn Đề Thi 6 Dạng Bài Tập</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">Tạo đề thi mới</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Soạn thảo các câu hỏi và thiết lập cấu hình thi trực tuyến chống gian lận</p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => navigate(-1)} className="rounded-xl text-xs font-semibold">
            Hủy bỏ
          </Button>
          <Button 
            leftIcon={<Save className="w-4 h-4" />} 
            onClick={handleSaveExam} 
            isLoading={isSubmitting}
            className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-800 hover:to-indigo-700 text-white font-display font-bold text-xs rounded-xl shadow-md shadow-purple-600/25 px-5 py-2.5"
          >
            Xuất bản đề thi
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-2xl flex items-center gap-3 text-xs font-medium leading-relaxed">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* General Settings Card */}
      <Card className="rounded-2xl border border-slate-200/80 shadow-2xs bg-white p-6 space-y-5">
        <h3 className="font-display font-bold text-base text-slate-800 border-b border-slate-100 pb-3">
          Thiết lập chung bài kiểm tra
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <Input label="Tiêu đề bài kiểm tra" value={title} onChange={e => setTitle(e.target.value)} placeholder="VD: Đề thi Giữa kỳ IELTS Academic #03" required />
          </div>
          <div className="md:col-span-2">
            <Input label="Mô tả / Hướng dẫn làm bài" value={description} onChange={e => setDescription(e.target.value)} placeholder="VD: Bài thi gồm 6 phần kỹ năng, thời gian 45 phút, không sử dụng tài liệu..." />
          </div>
          <Input label="Thời lượng làm bài (phút)" type="number" min={1} value={duration} onChange={e => setDuration(Number(e.target.value))} required />
          <div className="flex items-center mt-6">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={shuffle} onChange={e => setShuffle(e.target.checked)} className="w-4.5 h-4.5 text-purple-600 rounded border-slate-300 focus:ring-purple-500 cursor-pointer" />
              <span className="text-slate-700 font-medium text-xs">Xáo trộn câu hỏi khi học sinh làm bài</span>
            </label>
          </div>
          <Input label="Thời gian bắt đầu mở thi (tùy chọn)" type="datetime-local" value={startTime} onChange={e => setStartTime(e.target.value)} />
          <Input label="Hạn chót đóng thi (tùy chọn)" type="datetime-local" value={endTime} onChange={e => setEndTime(e.target.value)} />
        </div>
      </Card>

      {/* Quick Add Palette (Stitch Screen 8) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-display font-bold text-slate-900">
              Danh sách câu hỏi ({questions.length} câu • Tổng: {totalPoints} điểm)
            </h2>
            <p className="text-xs text-slate-400">Bấm nút bên dưới để thêm nhanh dạng bài tập:</p>
          </div>
        </div>

        {/* 6 Quick Add Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          <button
            type="button"
            onClick={() => addQuestion('MULTIPLE_CHOICE')}
            className="p-3 rounded-2xl bg-white border border-blue-200/80 hover:border-blue-500 hover:bg-blue-50/50 transition-all text-center flex flex-col items-center gap-1.5 shadow-2xs group"
          >
            <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
              MC
            </div>
            <span className="text-[11px] font-bold text-slate-700 group-hover:text-blue-700">+ Trắc nghiệm</span>
          </button>

          <button
            type="button"
            onClick={() => addQuestion('FILL_IN_BLANK')}
            className="p-3 rounded-2xl bg-white border border-amber-200/80 hover:border-amber-500 hover:bg-amber-50/50 transition-all text-center flex flex-col items-center gap-1.5 shadow-2xs group"
          >
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
              ___
            </div>
            <span className="text-[11px] font-bold text-slate-700 group-hover:text-amber-700">+ Điền từ</span>
          </button>

          <button
            type="button"
            onClick={() => addQuestion('MATCHING')}
            className="p-3 rounded-2xl bg-white border border-emerald-200/80 hover:border-emerald-500 hover:bg-emerald-50/50 transition-all text-center flex flex-col items-center gap-1.5 shadow-2xs group"
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
              ⇄
            </div>
            <span className="text-[11px] font-bold text-slate-700 group-hover:text-emerald-700">+ Nối cặp từ</span>
          </button>

          <button
            type="button"
            onClick={() => addQuestion('ORDERING')}
            className="p-3 rounded-2xl bg-white border border-pink-200/80 hover:border-pink-500 hover:bg-pink-50/50 transition-all text-center flex flex-col items-center gap-1.5 shadow-2xs group"
          >
            <div className="w-7 h-7 rounded-lg bg-pink-100 text-pink-700 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
              1-4
            </div>
            <span className="text-[11px] font-bold text-slate-700 group-hover:text-pink-700">+ Sắp xếp câu</span>
          </button>

          <button
            type="button"
            onClick={() => addQuestion('LISTENING')}
            className="p-3 rounded-2xl bg-white border border-sky-200/80 hover:border-sky-500 hover:bg-sky-50/50 transition-all text-center flex flex-col items-center gap-1.5 shadow-2xs group"
          >
            <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
              🎧
            </div>
            <span className="text-[11px] font-bold text-slate-700 group-hover:text-sky-700">+ Nghe Audio</span>
          </button>

          <button
            type="button"
            onClick={() => addQuestion('ESSAY')}
            className="p-3 rounded-2xl bg-white border border-purple-200/80 hover:border-purple-500 hover:bg-purple-50/50 transition-all text-center flex flex-col items-center gap-1.5 shadow-2xs group"
          >
            <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
              ✍️
            </div>
            <span className="text-[11px] font-bold text-slate-700 group-hover:text-purple-700">+ Tự luận</span>
          </button>
        </div>

        {/* Questions Stream */}
        {questions.length === 0 ? (
          <div className="p-12 border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center text-slate-500 bg-white shadow-2xs">
            <LayoutTemplate className="w-12 h-12 mb-3 text-purple-300" />
            <p className="font-display font-bold text-slate-800 text-sm mb-1">Chưa có câu hỏi nào</p>
            <p className="text-xs text-slate-400">Chọn 1 trong 6 dạng câu hỏi ở thanh công cụ phía trên để bắt đầu soạn đề.</p>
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
