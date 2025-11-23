import { MeetingMinutes } from '../types';
import { 
  Calendar, Clock, Users, Target, CheckCircle2,
  ListTodo, ArrowRight, Download, Copy, Mail, Sparkles, ChevronLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface MoMViewProps {
  data: MeetingMinutes;
  onReset: () => void;
}

export const MoMView = ({ data, onReset }: MoMViewProps) => {
  
  const copyToClipboard = () => {
    const text = JSON.stringify(data, null, 2);
    navigator.clipboard.writeText(text);
    alert("Raw JSON data copied to clipboard!");
  };

  const getPriorityVariant = (p: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (p) {
      case 'High': return 'destructive';
      case 'Medium': return 'default';
      case 'Low': return 'secondary';
      default: return 'outline';
    }
  };

  /**
   * Generates Outlook-compatible HTML using tables instead of divs.
   * This ensures high compatibility with email clients.
   */
  const generateEmailHtml = () => {
    const priorityColors: Record<string, string> = {
      High: '#fee2e2',
      Medium: '#fef3c7',
      Low: '#dcfce7',
    };
    const priorityText: Record<string, string> = {
      High: '#b91c1c',
      Medium: '#b45309',
      Low: '#15803d',
    };

    const actionItemsRows = data.actionItems.map(item => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-family: sans-serif; font-size: 14px; color: #334155;">${item.task}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-family: sans-serif; font-size: 14px; color: #334155;">${item.owner}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-family: sans-serif; font-size: 14px; color: #64748b;">${item.dueDate}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-family: sans-serif;">
          <span style="background-color: ${priorityColors[item.priority] || '#f3f4f6'}; color: ${priorityText[item.priority] || '#374151'}; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; border: 1px solid ${priorityColors[item.priority] || '#e5e7eb'};">
            ${item.priority}
          </span>
        </td>
      </tr>
    `).join('');

    const keyDecisionsList = data.keyDecisions.map(d => 
      `<tr>
         <td width="20" valign="top" style="padding-bottom: 8px;">•</td>
         <td style="padding-bottom: 8px; font-family: sans-serif; color: #334155;">${d}</td>
       </tr>`
    ).join('');

    return `
<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
<title>Minutes of Meeting</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td style="padding: 20px 0 30px 0;">
        <table align="center" border="0" cellpadding="0" cellspacing="0" width="600" style="border: 1px solid #cbd5e1; border-collapse: separate; border-radius: 8px; background-color: #ffffff; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
          
          <!-- Header -->
          <tr>
            <td bgcolor="#1e293b" style="padding: 30px 30px 30px 30px; color: #ffffff;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="font-size: 24px; font-weight: bold; font-family: sans-serif;">${data.title}</td>
                </tr>
                <tr>
                  <td style="padding-top: 10px; font-size: 13px; color: #94a3b8; font-family: sans-serif;">
                    ${data.date} &nbsp;|&nbsp; ${data.duration} &nbsp;|&nbsp; ${data.mood} Atmosphere
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Summary -->
          <tr>
            <td style="padding: 30px 30px 20px 30px;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="font-size: 16px; font-weight: bold; color: #0f172a; font-family: sans-serif; border-bottom: 2px solid #f1f5f9; padding-bottom: 10px;">Executive Summary</td>
                </tr>
                <tr>
                  <td style="padding-top: 15px; color: #334155; font-family: sans-serif; line-height: 24px;">
                    ${data.summary}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Key Decisions -->
          <tr>
            <td style="padding: 0 30px 20px 30px;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="font-size: 16px; font-weight: bold; color: #0f172a; font-family: sans-serif; border-bottom: 2px solid #f1f5f9; padding-bottom: 10px;">Key Decisions</td>
                </tr>
                <tr>
                  <td style="padding-top: 15px;">
                    <table border="0" cellpadding="0" cellspacing="0" width="100%">
                      ${keyDecisionsList}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Action Items Table -->
          <tr>
            <td style="padding: 0 30px 20px 30px;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="font-size: 16px; font-weight: bold; color: #0f172a; font-family: sans-serif; border-bottom: 2px solid #f1f5f9; padding-bottom: 10px;">Action Items</td>
                </tr>
                <tr>
                  <td style="padding-top: 15px;">
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse;">
                      <thead>
                        <tr style="background-color: #f8fafc;">
                          <th align="left" style="padding: 8px; border-bottom: 2px solid #e2e8f0; font-family: sans-serif; font-size: 12px; color: #64748b; text-transform: uppercase;">Task</th>
                          <th align="left" style="padding: 8px; border-bottom: 2px solid #e2e8f0; font-family: sans-serif; font-size: 12px; color: #64748b; text-transform: uppercase;">Owner</th>
                          <th align="left" style="padding: 8px; border-bottom: 2px solid #e2e8f0; font-family: sans-serif; font-size: 12px; color: #64748b; text-transform: uppercase;">Due</th>
                          <th align="left" style="padding: 8px; border-bottom: 2px solid #e2e8f0; font-family: sans-serif; font-size: 12px; color: #64748b; text-transform: uppercase;">Priority</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${actionItemsRows}
                      </tbody>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Next Steps & Footer -->
          <tr>
            <td style="padding: 0 30px 30px 30px;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f0f9ff; border-radius: 6px; border: 1px solid #bae6fd;">
                <tr>
                  <td style="padding: 15px;">
                    <b style="color: #0284c7; font-family: sans-serif; font-size: 14px; text-transform: uppercase;">Next Steps</b><br/>
                    <span style="color: #334155; font-family: sans-serif; font-size: 14px;">${data.nextSteps}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <tr>
             <td align="center" style="padding: 20px; color: #94a3b8; font-family: sans-serif; font-size: 12px;">
                Generated by Nexus AI MoM Generator
             </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;
  };

  const handleDownloadEmail = () => {
    const html = generateEmailHtml();
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MoM-${data.date}-${data.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyEmailToClipboard = () => {
    const html = generateEmailHtml();
    const type = "text/html";
    const blob = new Blob([html], { type });
    const dataItems = [new ClipboardItem({ [type]: blob })];
    
    navigator.clipboard.write(dataItems).then(() => {
        alert("Outlook-compatible email copied to clipboard!");
    }, () => {
        alert("Could not copy HTML directly. Please use the Export button.");
    });
  };

  return (
    <div className="relative pb-20 animate-fade-in">
      {/* Floating Header / Toolbar */}
      <div className="sticky top-6 z-30 mx-auto max-w-4xl mb-8">
        <div className="bg-slate-900/90 backdrop-blur-md text-white rounded-2xl shadow-2xl p-3 sm:p-4 flex flex-col sm:flex-row justify-between items-center gap-4 border border-white/10 ring-1 ring-black/5">
            <div className="flex items-center gap-4 w-full sm:w-auto">
                <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={onReset} 
                    className="hover:bg-white/10 text-slate-300 hover:text-white group"
                >
                    <ChevronLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                </Button>
                <div className="flex flex-col">
                    <h2 className="font-semibold text-sm text-slate-200">Minutes Generated</h2>
                    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Ready to Share</p>
                </div>
            </div>
            
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <Button 
                    variant="ghost"
                    size="sm"
                    onClick={copyEmailToClipboard} 
                    className="bg-white/10 hover:bg-white/20 text-white"
                    title="Copy for Outlook"
                >
                    <Mail className="w-4 h-4" />
                    <span className="hidden sm:inline">Copy Email</span>
                </Button>
                <Button 
                    size="sm"
                    onClick={handleDownloadEmail}
                    className="bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-900/20"
                    title="Download HTML"
                >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Export HTML</span>
                </Button>
                <Button 
                    variant="ghost"
                    size="icon"
                    onClick={copyToClipboard}
                    className="bg-white/10 hover:bg-white/20 text-white h-9 w-9"
                    title="Copy JSON Data"
                >
                    <Copy className="w-4 h-4" />
                </Button>
            </div>
        </div>
      </div>

      {/* Main Document Paper */}
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] overflow-hidden min-h-[1000px] border border-slate-200/60 print:shadow-none print:border-none relative">
        {/* Paper top texture/gradient */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500"></div>

        {/* Document Header */}
        <div className="p-10 md:p-14 border-b border-slate-100">
             <div className="flex flex-col md:flex-row justify-between items-start gap-8">
                <div className="flex-1">
                    <Badge variant="secondary" className="mb-5 gap-2">
                        <Sparkles className="w-3 h-3 text-primary" />
                        AI Generated Minutes
                    </Badge>
                    <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight mb-6">
                        {data.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500 font-medium">
                        <div className="flex items-center gap-2.5">
                            <div className="p-1.5 bg-slate-100 rounded-md">
                                <Calendar className="w-4 h-4 text-slate-700" />
                            </div>
                            {data.date}
                        </div>
                        <div className="flex items-center gap-2.5">
                            <div className="p-1.5 bg-slate-100 rounded-md">
                                <Clock className="w-4 h-4 text-slate-700" />
                            </div>
                            {data.duration}
                        </div>
                        <Badge variant="outline" className="text-xs font-bold">
                           {data.mood}
                        </Badge>
                    </div>
                </div>
             </div>
        </div>

        {/* Content Body */}
        <div className="p-10 md:p-14 space-y-14">
            
            {/* Executive Summary */}
            <section>
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center border border-blue-100">
                        <Target className="w-5 h-5 text-blue-600" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">Executive Summary</h3>
                </div>
                <div className="text-slate-700 leading-8 text-lg font-light border-l-4 border-blue-100 pl-6">
                    {data.summary}
                </div>
            </section>

            {/* Decisions & Attendees Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                 <div className="md:col-span-2">
                     <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center border border-emerald-100">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 tracking-tight">Key Decisions</h3>
                    </div>
                     <ul className="space-y-4">
                        {data.keyDecisions.map((decision, idx) => (
                            <li key={idx} className="flex items-start gap-4 p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-xs font-bold mt-0.5">
                                    {idx + 1}
                                </span>
                                <span className="text-slate-700 leading-relaxed font-medium">{decision}</span>
                            </li>
                        ))}
                     </ul>
                 </div>
                 
                 <div className="md:col-span-1">
                    <Card className="h-full">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2 mb-6 text-slate-900 font-bold">
                                <Users className="w-4 h-4 text-indigo-500" />
                                Attendees
                            </div>
                            <div className="flex flex-col gap-3">
                                {data.attendees.map((person, idx) => (
                                    <div key={idx} className="flex items-center gap-3 group">
                                        <div className="w-8 h-8 rounded-full bg-white text-indigo-600 flex items-center justify-center text-xs font-bold border border-indigo-100 shadow-sm group-hover:scale-110 transition-transform">
                                            {person.charAt(0)}
                                        </div>
                                        <span className="text-sm font-medium text-slate-600">{person}</span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                 </div>
            </div>

            <Separator />

            {/* Action Items */}
            <section>
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center border border-orange-100">
                        <ListTodo className="w-5 h-5 text-orange-500" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">Action Items</h3>
                </div>
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                    <table className="min-w-full divide-y divide-slate-100">
                        <thead className="bg-slate-50/80">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Task Details</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider w-32">Owner</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider w-32">Due</th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider w-24">Priority</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-50">
                            {data.actionItems.map((item, idx) => (
                                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-4 text-sm text-slate-900 font-medium">{item.task}</td>
                                    <td className="px-6 py-4 text-sm text-slate-500">
                                        <div className="flex items-center gap-2">
                                            <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">
                                                {item.owner.charAt(0)}
                                            </div>
                                            {item.owner}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-slate-500 font-mono text-xs">{item.dueDate}</td>
                                    <td className="px-6 py-4">
                                        <Badge variant={getPriorityVariant(item.priority)} className="shadow-sm">
                                            {item.priority}
                                        </Badge>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

             {/* Next Steps Footer */}
            <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 p-8 rounded-2xl border border-blue-100/50 flex gap-5 items-start">
                 <div className="p-2.5 bg-white rounded-xl shadow-sm text-blue-600 flex-shrink-0 border border-blue-50">
                     <ArrowRight className="w-5 h-5" />
                 </div>
                 <div>
                     <h4 className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-2">Following Steps</h4>
                     <p className="text-slate-600 font-medium leading-relaxed">{data.nextSteps}</p>
                 </div>
            </div>
        </div>
      </div>
    </div>
  );
};