param([Parameter(Mandatory)][string]$Script,[string[]]$ScriptArgs=@(),[int]$Seconds=25)
$ErrorActionPreference='Stop'
$runtimeExe=(Get-Command node).Source
$runtimeModules=Join-Path (Split-Path (Split-Path $runtimeExe -Parent) -Parent) 'node_modules'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class MatchTestJob {
 [StructLayout(LayoutKind.Sequential)] public struct Basic {
  public long perProcessTime,perJobTime; public uint flags; public UIntPtr minWorking,maxWorking;
  public uint activeCount; public UIntPtr affinity; public uint priority,scheduling;
 }
 [StructLayout(LayoutKind.Sequential)] public struct Counters { public ulong read,write,other,readBytes,writeBytes,otherBytes; }
 [StructLayout(LayoutKind.Sequential)] public struct Limits {
  public Basic basic; public Counters io; public UIntPtr processBytes,jobBytes,peakProcessBytes,peakJobBytes;
 }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] public static extern IntPtr CreateJobObject(IntPtr a,string n);
 [DllImport("kernel32.dll",SetLastError=true)] public static extern bool SetInformationJobObject(IntPtr job,int type,ref Limits data,uint size);
 [DllImport("kernel32.dll",SetLastError=true)] public static extern bool AssignProcessToJobObject(IntPtr job,IntPtr process);
 [DllImport("kernel32.dll")] public static extern bool CloseHandle(IntPtr job);
 public static IntPtr Open() {
  var job=CreateJobObject(IntPtr.Zero,null);
  if(job==IntPtr.Zero) throw new System.ComponentModel.Win32Exception();
  var info=new Limits();
  info.basic.flags=0x2300; // Process commit limit, job commit limit, terminate children when this job closes.
  info.processBytes=(UIntPtr)(160u*1024u*1024u); info.jobBytes=info.processBytes;
  if(!SetInformationJobObject(job,9,ref info,(uint)Marshal.SizeOf(typeof(Limits)))) {
   var error=Marshal.GetLastWin32Error(); CloseHandle(job);throw new System.ComponentModel.Win32Exception(error);
  }
  return job;
 }
}
'@
$source=(Resolve-Path -LiteralPath $Script).Path
$settings=[Diagnostics.ProcessStartInfo]::new()
$settings.FileName=$runtimeExe
$settings.WorkingDirectory=(Get-Location).Path
$settings.UseShellExecute=$false
$settings.CreateNoWindow=$true
$settings.RedirectStandardInput=$true
$settings.Environment['NODE_PATH']=$runtimeModules
$settings.Environment['UV_THREADPOOL_SIZE']='2'
foreach($part in @('--max-old-space-size=56','--max-semi-space-size=2','--v8-pool-size=1','-e',"process.stdin.once('data',()=>{process.stdin.pause();process.stdin.unref();require('node:module').runMain()})",'--',$source)+$ScriptArgs){$settings.ArgumentList.Add($part)}
$job=[MatchTestJob]::Open()
$proc=[Diagnostics.Process]::new()
$proc.StartInfo=$settings
$started=$false
try {
 $started=$proc.Start()
 if(!$started){throw 'Could not start the test process.'}
 if(![MatchTestJob]::AssignProcessToJobObject($job,$proc.Handle)){throw [ComponentModel.Win32Exception]::new([Runtime.InteropServices.Marshal]::GetLastWin32Error())}
 $proc.StandardInput.WriteLine('start')
 $proc.StandardInput.Close()
 $timer=[Diagnostics.Stopwatch]::StartNew()
 $peak=0L
 while(!$proc.WaitForExit(150)){
  $proc.Refresh();$peak=[Math]::Max($peak,$proc.PeakWorkingSet64)
  if($timer.Elapsed.TotalSeconds -gt $Seconds){throw "Stopped the bounded test at $Seconds seconds."}
 }
 $exitCode=$proc.ExitCode
 Write-Output ("Bounded test finished in {0:N1}s, sampled peak working set {1:N1} MiB, total commit limit 160 MiB." -f $timer.Elapsed.TotalSeconds,($peak/1MB))
 if($exitCode -ne 0){throw "Test exited with code $exitCode."}
} finally {
 if($started -and !$proc.HasExited){$proc.Kill()}
 [void][MatchTestJob]::CloseHandle($job)
 $proc.Dispose()
}
