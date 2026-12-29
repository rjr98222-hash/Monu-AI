import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:speech_to_text/speech_to_text.dart' as stt;

void main() => runApp(const MonuApp());

class MonuApp extends StatelessWidget {
  const MonuApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'MONU AI', debugShowCheckedModeBanner: false,
    theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF6558D3), brightness: Brightness.dark), useMaterial3: true, scaffoldBackgroundColor: const Color(0xFF101018)),
    home: const AssistantHome(),
  );
}

class ChatLine {
  final String text;
  final bool user;
  const ChatLine(this.text, this.user);
}

class AssistantHome extends StatefulWidget {
  const AssistantHome({super.key});
  @override
  State<AssistantHome> createState() => _AssistantHomeState();
}

class _AssistantHomeState extends State<AssistantHome> {
  final stt.SpeechToText _speech = stt.SpeechToText();
  final FlutterTts _tts = FlutterTts();
  final TextEditingController _input = TextEditingController();
  final List<ChatLine> _chat = [const ChatLine('আসসালামু আলাইকুম! আমি MONU AI। কীভাবে সাহায্য করতে পারি?', false)];
  bool _listening = false, _busy = false;
  String _apiKey = '', _status = 'Ready';

  @override
  void initState() { super.initState(); _loadKey(); _tts.setLanguage('bn-BD'); _tts.setSpeechRate(0.48); }

  Future<void> _loadKey() async {
    final p = await SharedPreferences.getInstance();
    if (mounted) setState(() => _apiKey = p.getString('openai_api_key') ?? '');
  }

  Future<void> _settings() async {
    final c = TextEditingController(text: _apiKey);
    await showDialog(context: context, builder: (ctx) => AlertDialog(
      title: const Text('MONU AI Settings'),
      content: TextField(controller: c, obscureText: true, decoration: const InputDecoration(labelText: 'OpenAI API key', hintText: 'sk-...', helperText: 'Keyটি এই ডিভাইসে সংরক্ষিত থাকবে।')),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
        FilledButton(onPressed: () async {
          final p = await SharedPreferences.getInstance();
          await p.setString('openai_api_key', c.text.trim());
          if (mounted) setState(() => _apiKey = c.text.trim());
          if (ctx.mounted) Navigator.pop(ctx);
        }, child: const Text('Save')),
      ],
    ));
    c.dispose();
  }

  Future<void> _listen() async {
    if (_listening) { await _speech.stop(); setState(() { _listening = false; _status = 'Ready'; }); return; }
    final ok = await _speech.initialize(
      onStatus: (s) { if (mounted && s == 'done') setState(() => _listening = false); },
      onError: (_) { if (mounted) setState(() { _listening = false; _status = 'Microphone unavailable'; }); },
    );
    if (!ok) { setState(() => _status = 'Speech recognition unavailable'); return; }
    setState(() { _listening = true; _status = 'Listening…'; });
    await _speech.listen(localeId: 'bn_BD', onResult: (r) {
      setState(() => _input.text = r.recognizedWords);
      if (r.finalResult) { setState(() => _listening = false); if (_input.text.trim().isNotEmpty) _send(); }
    });
  }

  Future<void> _send() async {
    final question = _input.text.trim();
    if (question.isEmpty || _busy) return;
    _input.clear();
    setState(() { _chat.add(ChatLine(question, true)); _busy = true; _status = 'Thinking…'; });
    if (_apiKey.isEmpty) {
      const answer = 'AI উত্তর পেতে Settings থেকে OpenAI API key যোগ করুন।';
      setState(() { _chat.add(const ChatLine(answer, false)); _busy = false; _status = 'API key required'; });
      await _tts.speak(answer); return;
    }
    try {
      final response = await http.post(Uri.parse('https://api.openai.com/v1/chat/completions'),
        headers: {'Authorization': 'Bearer $_apiKey', 'Content-Type': 'application/json'},
        body: jsonEncode({'model':'gpt-4o-mini','messages':[
          {'role':'system','content':'You are MONU AI, a friendly concise personal voice assistant. Reply in the same language as the user; use Bangla when the user speaks Bangla.'},
          ..._chat.take(_chat.length - 1).map((m) => {'role':m.user ? 'user':'assistant','content':m.text}),
          {'role':'user','content':question}
        ],'temperature':0.7})).timeout(const Duration(seconds:45));
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (response.statusCode < 200 || response.statusCode >= 300) throw Exception(data['error']?['message'] ?? 'API request failed');
      final answer = data['choices'][0]['message']['content'].toString().trim();
      setState(() { _chat.add(ChatLine(answer,false)); _busy = false; _status = 'Ready'; });
      await _tts.speak(answer);
    } catch (_) {
      const answer = 'দুঃখিত, সংযোগে সমস্যা হয়েছে। API key এবং ইন্টারনেট সংযোগ পরীক্ষা করুন।';
      setState(() { _chat.add(const ChatLine(answer,false)); _busy = false; _status = 'Connection error'; });
    }
  }

  @override
  void dispose() { _input.dispose(); _speech.stop(); _tts.stop(); super.dispose(); }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Row(children:[CircleAvatar(radius:16,backgroundColor:Color(0xFF6558D3),child:Icon(Icons.graphic_eq,size:18)),SizedBox(width:10),Text('MONU AI',style:TextStyle(fontWeight:FontWeight.w700,letterSpacing:1))]),actions:[IconButton(onPressed:_settings,icon:const Icon(Icons.settings_outlined))]),
    body: Column(children:[
      Expanded(child:ListView.builder(padding:const EdgeInsets.all(16),itemCount:_chat.length,itemBuilder:(context,i){
        final m=_chat[i];
        return Align(alignment:m.user?Alignment.centerRight:Alignment.centerLeft,child:Container(
          constraints:BoxConstraints(maxWidth:MediaQuery.of(context).size.width*.82),
          margin:const EdgeInsets.symmetric(vertical:6),padding:const EdgeInsets.symmetric(horizontal:15,vertical:12),
          decoration:BoxDecoration(color:m.user?const Color(0xFF6558D3):const Color(0xFF20202C),borderRadius:BorderRadius.circular(18)),
          child:Text(m.text,style:const TextStyle(fontSize:15,height:1.45))));
      })),
      if(_busy) const LinearProgressIndicator(minHeight:2),
      Padding(padding:const EdgeInsets.fromLTRB(14,10,14,8),child:Row(children:[
        Expanded(child:TextField(controller:_input,textInputAction:TextInputAction.send,onSubmitted:(_)=>_send(),minLines:1,maxLines:4,decoration:InputDecoration(hintText:'MONU-কে কিছু জিজ্ঞেস করুন…',filled:true,fillColor:const Color(0xFF20202C),border:OutlineInputBorder(borderRadius:BorderRadius.circular(24),borderSide:BorderSide.none),contentPadding:const EdgeInsets.symmetric(horizontal:18,vertical:13)))),
        const SizedBox(width:8),IconButton.filled(onPressed:_busy?null:_send,icon:const Icon(Icons.send_rounded))
      ])),
      Padding(padding:const EdgeInsets.fromLTRB(14,0,14,18),child:Row(children:[
        Expanded(child:Text(_status,style:TextStyle(color:Colors.white.withOpacity(.55),fontSize:12))),
        FilledButton.tonalIcon(onPressed:_busy?null:_listen,icon:Icon(_listening?Icons.stop_rounded:Icons.mic_rounded),label:Text(_listening?'Stop':'Speak'))
      ]))
    ]),
  );
}
