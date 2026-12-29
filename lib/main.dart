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

class _BackendSettings {
  final String url, token;
  const _BackendSettings(this.url, this.token);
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
  String _backendUrl = '', _accessToken = '', _status = 'Ready';

  @override
  void initState() { super.initState(); _loadSettings(); _tts.setLanguage('bn-BD'); _tts.setSpeechRate(0.48); }

  Future<void> _loadSettings() async {
    final p = await SharedPreferences.getInstance();
    if (mounted) setState(() {
      _backendUrl = p.getString('monu_backend_url') ?? '';
      _accessToken = p.getString('monu_access_token') ?? '';
    });
  }

  Future<void> _settings() async {
    final url = TextEditingController(text: _backendUrl);
    final token = TextEditingController(text: _accessToken);
    await showDialog(context: context, builder: (ctx) => AlertDialog(
      title: const Text('MONU AI Settings'),
      content: SingleChildScrollView(child: Column(mainAxisSize: MainAxisSize.min, children: [
        TextField(controller: url, keyboardType: TextInputType.url, decoration: const InputDecoration(labelText: 'Backend URL', hintText: 'https://your-worker.workers.dev/chat')),
        const SizedBox(height: 12),
        TextField(controller: token, obscureText: true, decoration: const InputDecoration(labelText: 'MONU access token', helperText: 'এখানে OpenAI API key দেবেন না।')),
      ])),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
        FilledButton(onPressed: () async {
          final p = await SharedPreferences.getInstance();
          await p.setString('monu_backend_url', url.text.trim());
          await p.setString('monu_access_token', token.text.trim());
          if (mounted) setState(() { _backendUrl = url.text.trim(); _accessToken = token.text.trim(); });
          if (ctx.mounted) Navigator.pop(ctx);
        }, child: const Text('Save')),
      ],
    ));
    url.dispose(); token.dispose();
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
      if (!mounted) return;
      setState(() => _input.text = r.recognizedWords);
      if (r.finalResult) { setState(() => _listening = false); if (_input.text.trim().isNotEmpty) _send(); }
    });
  }

  Future<void> _send() async {
    final question = _input.text.trim();
    if (question.isEmpty || _busy) return;
    _input.clear();
    setState(() { _chat.add(ChatLine(question, true)); _busy = true; _status = 'Thinking…'; });
    if (_backendUrl.isEmpty || _accessToken.isEmpty) {
      const answer = 'প্রথমবার ব্যবহারের আগে Settings-এ Backend URL এবং MONU access token যোগ করুন। OpenAI API key এখানে দেবেন না।';
      setState(() { _chat.add(const ChatLine(answer, false)); _busy = false; _status = 'Setup required'; });
      await _tts.speak(answer); return;
    }
    try {
      final uri = Uri.parse(_backendUrl);
      if (uri.scheme != 'https' || !uri.hasAuthority) throw const FormatException('HTTPS URL required');
      final messages = <Map<String, String>>[
        {'role':'system','content':'You are MONU AI, a friendly concise personal voice assistant. Reply in the same language as the user; use Bangla when the user speaks Bangla.'},
        ..._chat.take(_chat.length - 1).map((m) => {'role':m.user ? 'user':'assistant','content':m.text}),
        {'role':'user','content':question}
      ];
      final response = await http.post(uri,
        headers: {'Authorization': 'Bearer $_accessToken', 'Content-Type': 'application/json'},
        body: jsonEncode({'messages': messages})).timeout(const Duration(seconds:45));
      final data = jsonDecode(utf8.decode(response.bodyBytes));
      if (response.statusCode < 200 || response.statusCode >= 300) {
        final parts = [
          data['error'],
          data['upstream_status'],
          data['error_code'],
          data['message']
        ].where((v) => v != null && v.toString().trim().isNotEmpty);
        throw Exception(parts.join(' | '));
      }
      final answer = data['answer'].toString().trim();
      if (answer.isEmpty) throw Exception('Empty answer');
      setState(() { _chat.add(ChatLine(answer,false)); _busy = false; _status = 'Ready'; });
      await _tts.speak(answer);
    } catch (e) {
      final detail = e.toString();
      final safeDetail = detail.length > 180 ? detail.substring(0, 180) : detail;
      final answer = 'দুঃখিত, সংযোগে সমস্যা হয়েছে। বিস্তারিত: $safeDetail';
      if (mounted) {
        setState(() { _chat.add(ChatLine(answer,false)); _busy = false; _status = 'Connection error'; });
      }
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
