warning: in the working copy of 'gold/views.py', LF will be replaced by CRLF the next time Git touches it
[1mdiff --git a/gold/views.py b/gold/views.py[m
[1mindex a951e25..3954d1d 100644[m
[1m--- a/gold/views.py[m
[1m+++ b/gold/views.py[m
[36m@@ -33,17 +33,17 @@[m [mdef registration(request):[m
 [m
     if "@" not in email:[m
         return render(request, "registration.html", {[m
[31m-            "error": "Email-ро дуруст ворид кунед.",[m
[32m+[m[32m            "error": "Email-ро дуруст ворид кунед",[m
             "username": username,"email": email,[m
         })[m
 [m
[31m-    if len(password) < 8:[m
[32m+[m[32m    if len(password) <8:[m
         return render(request, "registration.html", {[m
             "error": "Рамз бояд камаш 8 аломат дошта бошад.",[m
             "username": username,"email": email,[m
         })[m
 [m
[31m-    user = User.objects.filter(email__iexact=email).first()[m
[32m+[m[32m    user =User.objects.filter(email__iexact=email).first()[m
     if user and user.is_active:[m
         return render(request, "registration.html", {[m
             "error": "Ин email аллакай сабти ном шудааст. Ба саҳифаи воридшавӣ гузаред.",[m
[36m@@ -65,11 +65,8 @@[m [mdef registration(request):[m
     code = "".join(secrets.choice(string.digits) for _ in range(5))[m
     try:[m
         send_mail([m
[31m-            "Рамзи тасдиқи SAIDGOLD",[m
[31m-            f"Рамзи тасдиқ: {code}\nРамз 10 дақиқа эътибор дорад.",[m
[31m-            None,[m
[31m-            [email],[m
[31m-            fail_silently=False,[m
[32m+[m[32m            "Рамзи тасдиқи SAIDGOLD",f"Рамзи тасдиқ: {code}\nРамз 10 дақиқа эътибор дорад",None,[m
[32m+[m[32m            [email],fail_silently=False,[m
         )[m
     except Exception:[m
         return render(request, "registration.html", {[m
[36m@@ -86,12 +83,13 @@[m [mdef registration(request):[m
 def confirm_email(request):[m
     if request.method != "POST":[m
         return render(request, "confirm_email.html")[m
[31m-[m
     code = request.POST.get("code", "").strip()[m
     saved_code = request.session.get("email_code")[m
     username = request.session.get("pending_user")[m
 [m
[31m-    if code != saved_code or not username:[m
[32m+[m
[32m+[m
[32m+[m[32m    if saved_code or not username:[m
         return render(request, "confirm_email.html", {[m
             "error": "Рамз нодуруст аст ё муҳлаташ гузаштааст",[m
         })[m

                   SSUUMMMMAARRYY OOFF LLEESSSS CCOOMMMMAANNDDSS

      Commands marked with * may be preceded by a number, _N.
      Notes in parentheses indicate the behavior if _N is given.
      A key preceded by a caret indicates the Ctrl key; thus ^K is ctrl-K.

  h  H                 Display this help.
  q  :q  Q  :Q  ZZ     Exit.
 ---------------------------------------------------------------------------

                           MMOOVVIINNGG

  e  ^E  j  ^N  CR  *  Forward  one line   (or _N lines).
  y  ^Y  k  ^K  ^P  *  Backward one line   (or _N lines).
  ESC-j             *  Forward  one file line (or _N file lines).
  ESC-k             *  Backward one file line (or _N file lines).
  f  ^F  ^V  SPACE  *  Forward  one window (or _N lines).
  b  ^B  ESC-v      *  Backward one window (or _N lines).
  z                 *  Forward  one window (and set window to _N).
  w                 *  Backward one window (and set window to _N).
  ESC-SPACE         *  Forward  one window, but don't stop at end-of-file.
  ESC-b             *  Backward one window, but don't stop at beginning-of-file.
  d  ^D             *  Forward  one half-window (and set half-window to _N).
  u  ^U             *  Backward one half-window (and set half-window to _N).
